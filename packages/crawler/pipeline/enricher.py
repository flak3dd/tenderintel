"""Enrichment pipeline for TenderIntel AU.

Performs:
- ABR (Australian Business Register) lookups for supplier/agency ABN validation
- Supplier capability matching against tender UNSPSC categories
- Geographic relevance scoring
"""

import logging
import re
import urllib.request
import urllib.parse
import json
from dataclasses import dataclass, field
from typing import Any

logger = logging.getLogger(__name__)

ABR_API_BASE = "https://abr.business.gov.au/json"


@dataclass
class EnrichedSupplier:
    abn: str
    name: str
    entity_type: str | None = None
    state: str | None = None
    postcode: str | None = None
    active: bool = True
    category_match_score: float = 0.0
    matched_categories: list[str] = field(default_factory=list)


@dataclass
class TenderEnrichment:
    portal_id: str
    agency_abn: str | None = None
    agency_entity_type: str | None = None
    matching_suppliers: list[EnrichedSupplier] = field(default_factory=list)
    geo_relevance: dict[str, float] = field(default_factory=dict)
    category_descriptions: dict[str, str] = field(default_factory=dict)


# UNSPSC code descriptions for Australian government common categories
UNSPSC_DESCRIPTIONS = {
    "43230000": "Software",
    "43232000": "Network Hardware",
    "43222500": "Communications Equipment",
    "80101500": "Management Advisory Services",
    "80111500": "Information Technology Consulting",
    "81111500": "Computer Security",
    "81111501": "Intrusion Detection",
    "81111502": "Cryptography",
    "81111803": "Cloud Computing",
    "85120000": "Medical/Health Services",
    "72100000": "Building Construction",
    "72101500": "Road Construction",
    "72102000": "Maintenance and Repair",
}


class ABRClient:
    """Client for Australian Business Register public API."""

    def __init__(self, guid: str | None = None):
        """
        Args:
            guid: ABR API GUID (get from https://abr.business.gov.au/Tools/SystemAuthentication)
        """
        self.guid = guid or "demo"  # demo GUID has limited quota

    def lookup_abn(self, abn: str) -> dict[str, Any] | None:
        """Look up an ABN in the ABR."""
        clean_abn = re.sub(r"\s+", "", abn)
        url = f"{ABR_API_BASE}/AbnDetails.aspx?abn={clean_abn}&guid={self.guid}"

        try:
            req = urllib.request.Request(
                url,
                headers={"Accept": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=10) as response:
                data = json.loads(response.read().decode())
                return data
        except Exception as e:
            logger.warning(f"ABR lookup failed for ABN {abn}: {e}")
            return None

    def search_by_name(self, name: str, state: str | None = None) -> list[dict[str, Any]]:
        """Search ABR by business name."""
        params: dict[str, str] = {
            "name": name,
            "guid": self.guid,
            "searchType": "BusinessName",
        }
        if state:
            params["state"] = state

        url = f"{ABR_API_BASE}/Names.aspx?" + urllib.parse.urlencode(params)

        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=10) as response:
                data = json.loads(response.read().decode())
                return data.get("names", [])
        except Exception as e:
            logger.warning(f"ABR name search failed for '{name}': {e}")
            return []


class SupplierMatcher:
    """Match suppliers from database against tender UNSPSC categories."""

    def __init__(self, supplier_data: list[dict[str, Any]] | None = None):
        """
        Args:
            supplier_data: List of supplier dicts with category_codes, certifications etc.
        """
        self.suppliers = supplier_data or []

    def match_suppliers(
        self,
        tender_categories: list[str],
        min_score: float = 0.3,
    ) -> list[EnrichedSupplier]:
        """
        Find suppliers with matching capabilities for a tender.

        Scoring:
        - Each matching UNSPSC code at 4-digit level: 1.0
        - Each matching UNSPSC code at 2-digit level: 0.5
        - Each matching UNSPSC code at family (first 4 chars): 0.3
        """
        matched = []

        for supplier in self.suppliers:
            supplier_codes = supplier.get("category_codes", [])
            if not supplier_codes:
                continue

            score = 0.0
            matched_cats = []

            for tender_code in tender_categories:
                for supplier_code in supplier_codes:
                    if tender_code == supplier_code:
                        score += 1.0
                        matched_cats.append(tender_code)
                    elif tender_code[:4] == supplier_code[:4]:
                        score += 0.5
                        if tender_code not in matched_cats:
                            matched_cats.append(tender_code)
                    elif tender_code[:2] == supplier_code[:2]:
                        score += 0.3

            # Normalise score
            normalised = min(score / max(len(tender_categories), 1), 1.0)

            if normalised >= min_score:
                matched.append(EnrichedSupplier(
                    abn=supplier.get("abn", ""),
                    name=supplier.get("name", ""),
                    entity_type=supplier.get("entity_type"),
                    state=supplier.get("state"),
                    category_match_score=round(normalised, 3),
                    matched_categories=list(set(matched_cats)),
                ))

        return sorted(matched, key=lambda s: s.category_match_score, reverse=True)


class TenderEnricher:
    """Main enrichment pipeline for crawled tenders."""

    def __init__(
        self,
        abr_guid: str | None = None,
        supplier_data: list[dict[str, Any]] | None = None,
    ):
        self.abr_client = ABRClient(guid=abr_guid)
        self.supplier_matcher = SupplierMatcher(supplier_data=supplier_data)

    def enrich(
        self,
        portal_id: str,
        agency: str,
        categories: list[str],
        state: str,
    ) -> TenderEnrichment:
        """Run full enrichment for a tender."""
        enrichment = TenderEnrichment(portal_id=portal_id)

        # Add UNSPSC descriptions
        for code in categories:
            desc = UNSPSC_DESCRIPTIONS.get(code, f"UNSPSC {code}")
            enrichment.category_descriptions[code] = desc

        # Match suppliers
        enrichment.matching_suppliers = self.supplier_matcher.match_suppliers(categories)
        logger.info(
            f"Enrichment for {portal_id}: "
            f"{len(enrichment.matching_suppliers)} matching suppliers"
        )

        # Compute geo relevance (simple state-based scoring)
        geo_weights = {
            "FED": {"ACT": 1.0, "NSW": 0.8, "VIC": 0.8, "QLD": 0.7, "WA": 0.6, "SA": 0.6},
            "NSW": {"NSW": 1.0, "ACT": 0.7, "VIC": 0.5, "QLD": 0.4},
            "VIC": {"VIC": 1.0, "NSW": 0.5, "SA": 0.4},
            "QLD": {"QLD": 1.0, "NSW": 0.4},
            "WA": {"WA": 1.0},
            "SA": {"SA": 1.0, "VIC": 0.4},
            "ACT": {"ACT": 1.0, "NSW": 0.8, "FED": 0.9},
        }
        enrichment.geo_relevance = geo_weights.get(state, {state: 1.0})

        return enrichment
