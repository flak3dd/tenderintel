"""AusTender REST API crawler for Australian Government federal tenders."""
from __future__ import annotations

import logging
from typing import Any
import urllib.request
import json

from .base import BaseCrawler, CrawlerConfig, TenderDocument

logger = logging.getLogger(__name__)

AUSTENDER_API_BASE = "https://www.tenders.gov.au/api/v1"
AUSTENDER_WEB_BASE = "https://www.tenders.gov.au"


class AusTenderCrawler(BaseCrawler):
    """
    Crawler for AusTender - the Australian Government's procurement portal.

    Uses the AusTender public JSON API to retrieve:
    - ATM (Approach to Market) listings
    - CN (Contract Notices)
    - Multi-Use Lists (MULs)

    API docs: https://www.tenders.gov.au/api-docs
    """

    def __init__(self):
        config = CrawlerConfig(
            portal_id="austender",
            base_url=AUSTENDER_WEB_BASE,
            rate_limit_delay=2.0,
            max_retries=3,
        )
        super().__init__(config)
        self._init_robots_parser()

    def _fetch_json(self, url: str) -> Any:
        """Fetch JSON from AusTender API."""
        if not self._can_fetch(url):
            logger.warning(f"robots.txt disallows fetching: {url}")
            return None

        self._rate_limit()

        def do_request():
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": self.config.user_agent,
                    "Accept": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=30) as response:
                return json.loads(response.read().decode())

        return self._retry_with_backoff(do_request)

    def _parse_atm(self, item: dict[str, Any]) -> TenderDocument | None:
        """Parse an ATM (Approach to Market) record from AusTender API."""
        try:
            # AusTender API field mapping
            atm_id = item.get("atmId", "")
            if not atm_id:
                return None

            # Extract value range from contract value field
            value_min = None
            value_max = None
            contract_value = item.get("contractValue", {})
            if isinstance(contract_value, dict):
                value_min = contract_value.get("from")
                value_max = contract_value.get("to")

            # Map status
            status_map = {
                "Open": "open",
                "Closed": "closed",
                "Awarded": "awarded",
                "Cancelled": "closed",
            }
            raw_status = item.get("status", "Open")
            status = status_map.get(raw_status, "open")

            # Extract UNSPSC categories
            categories = []
            for cat in item.get("categories", []):
                if isinstance(cat, dict):
                    code = cat.get("code", "")
                    if code:
                        categories.append(code)
                elif isinstance(cat, str):
                    categories.append(cat)

            # Build documents list
            documents = []
            for doc in item.get("documents", []):
                if isinstance(doc, dict):
                    documents.append({
                        "name": doc.get("name", "Document"),
                        "url": doc.get("url", ""),
                    })

            portal_id = f"ATM-{atm_id}"
            raw_url = f"{AUSTENDER_WEB_BASE}/atm/show/{atm_id}"

            tender = TenderDocument(
                portal_id=portal_id,
                title=item.get("title", ""),
                description=item.get("description", "") or item.get("summary", ""),
                agency=item.get("agency", {}).get("name", "") if isinstance(item.get("agency"), dict) else item.get("agency", ""),
                state="FED",
                value_min=float(value_min) if value_min is not None else None,
                value_max=float(value_max) if value_max is not None else None,
                publish_date=item.get("publishDate", item.get("openDate", ""))[:10] if item.get("publishDate") else "",
                close_date=item.get("closeDate", "")[:10] if item.get("closeDate") else "",
                status=status,
                categories=categories,
                documents=documents,
                raw_url=raw_url,
                raw_data=item,
            )
            tender.compute_fingerprint()
            return tender

        except Exception as e:
            logger.error(f"Failed to parse ATM record: {e}", exc_info=True)
            return None

    def crawl(self) -> list[TenderDocument]:
        """
        Crawl AusTender for open ATMs.

        Returns list of TenderDocument instances.
        """
        tenders = []

        # Fetch open ATMs - page through results
        page = 1
        page_size = 50
        max_pages = 10  # Safety limit

        while page <= max_pages:
            url = (
                f"{AUSTENDER_API_BASE}/atms?"
                f"status=open&pageSize={page_size}&page={page}"
                f"&sortBy=publishDate&sortOrder=desc"
            )
            logger.info(f"Fetching AusTender ATMs page {page}: {url}")

            try:
                data = self._fetch_json(url)
                if not data:
                    break

                items = data.get("results", data.get("atms", []))
                if not items:
                    break

                for item in items:
                    tender = self._parse_atm(item)
                    if tender:
                        tenders.append(tender)

                # Check if more pages
                total = data.get("totalResults", data.get("total", 0))
                if page * page_size >= total:
                    break
                page += 1

            except Exception as e:
                logger.error(f"Failed to fetch page {page}: {e}")
                break

        logger.info(f"AusTender crawl complete: {len(tenders)} tenders fetched")
        return tenders

    def get_tender_detail(self, portal_id: str) -> TenderDocument | None:
        """Fetch detailed information for a specific ATM."""
        atm_id = portal_id.replace("ATM-", "")
        url = f"{AUSTENDER_API_BASE}/atms/{atm_id}"
        logger.info(f"Fetching AusTender detail for {portal_id}")

        try:
            data = self._fetch_json(url)
            if not data:
                return None
            return self._parse_atm(data)
        except Exception as e:
            logger.error(f"Failed to fetch detail for {portal_id}: {e}")
            return None

    def crawl_contract_notices(self, days_back: int = 30) -> list[TenderDocument]:
        """Crawl recently awarded contract notices."""
        tenders = []
        url = f"{AUSTENDER_API_BASE}/cn?daysBack={days_back}&pageSize=50"

        logger.info(f"Fetching AusTender contract notices (last {days_back} days)")
        try:
            data = self._fetch_json(url)
            if not data:
                return []

            for item in data.get("results", []):
                # Contract notices have slightly different structure
                cn_item = {**item, "status": "awarded"}
                tender = self._parse_atm(cn_item)
                if tender:
                    tenders.append(tender)

        except Exception as e:
            logger.error(f"Failed to fetch contract notices: {e}")

        return tenders
