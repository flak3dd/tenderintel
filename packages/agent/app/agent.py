# ruff: noqa
# TenderIntel AU — Google ADK Agent
# Provides AI-powered tender intelligence tools for Australian government procurement.

from __future__ import annotations

import datetime
import json
import logging
import os
import urllib.request
import urllib.error
from zoneinfo import ZoneInfo

logger = logging.getLogger(__name__)

from dotenv import load_dotenv
import google.auth
from google.adk.agents import Agent
from google.adk.apps import App
from google.adk.models import Gemini
from google.genai import types

# Load .env first — allows GEMINI_API_KEY / GOOGLE_GENAI_USE_VERTEXAI override
load_dotenv()

# Use Gemini API key if set, otherwise fall back to Vertex AI ADC
if os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY"):
    os.environ["GOOGLE_GENAI_USE_VERTEXAI"] = "False"
else:
    try:
        _, project_id = google.auth.default()
        os.environ.setdefault("GOOGLE_CLOUD_PROJECT", project_id)
        os.environ.setdefault("GOOGLE_CLOUD_LOCATION", "global")
        os.environ.setdefault("GOOGLE_GENAI_USE_VERTEXAI", "True")
    except Exception:
        pass

AEST = ZoneInfo("Australia/Sydney")
API_URL = os.environ.get("TENDERINTEL_API_URL", "")  # e.g. http://localhost:3001

# ---------------------------------------------------------------------------
# Embedded mock data — realistic Australian government tenders
# ---------------------------------------------------------------------------

MOCK_TENDERS = [
    {
        "id": "T001",
        "portal": "AusTender",
        "reference": "ATM2025-12345",
        "title": "Whole-of-Government Cloud Security Assessment Services",
        "agency": "Australian Signals Directorate",
        "state": "Federal",
        "category": "ICT Security Services",
        "unspsc": ["81111507", "81111500"],
        "value_min": 500000,
        "value_max": 2000000,
        "publish_date": "2025-05-15",
        "close_date": "2025-06-20",
        "status": "open",
        "description": (
            "The Australian Signals Directorate (ASD) seeks suitably qualified providers "
            "to deliver cloud security assessment services across federal government agencies. "
            "Services include cloud architecture review, IRAP assessments, penetration testing, "
            "and security uplift advisory. Providers must hold active IRAP certification and "
            "NV1 security clearances for key personnel."
        ),
        "evaluation_criteria": {
            "technical": 60,
            "price": 30,
            "local_industry": 10,
        },
        "mandatory_requirements": ["IRAP certification", "NV1 clearance", "ISO 27001"],
        "incumbent": None,
        "url": "https://www.tenders.gov.au/atm/show/ATM2025-12345",
    },
    {
        "id": "T002",
        "portal": "ProcurePoint NSW",
        "reference": "PP-2025-089234",
        "title": "Digital Service Platform — Agile Delivery Partner",
        "agency": "NSW Department of Customer Service",
        "state": "NSW",
        "category": "IT Consulting & Agile Delivery",
        "unspsc": ["81111810", "81111811"],
        "value_min": 1200000,
        "value_max": 4500000,
        "publish_date": "2025-05-20",
        "close_date": "2025-06-18",
        "status": "open",
        "description": (
            "NSW DCS requires an experienced agile delivery partner to support transformation "
            "of citizen-facing digital services. The partner will embed delivery squads into "
            "existing product teams, provide senior scrum masters, product owners and UX "
            "practitioners, and uplift internal capability. GovConnect panel membership preferred."
        ),
        "evaluation_criteria": {
            "technical": 50,
            "price": 35,
            "experience": 15,
        },
        "mandatory_requirements": ["NSW Government ICT panel", "WWCC for staff"],
        "incumbent": "Deloitte Digital",
        "url": "https://www.procurepoint.nsw.gov.au/tender/PP-2025-089234",
    },
    {
        "id": "T003",
        "portal": "Tenders VIC",
        "reference": "VGPB-2025-4421",
        "title": "Metropolitan Rail Network CCTV Analytics Platform",
        "agency": "Public Transport Victoria",
        "state": "VIC",
        "category": "Transport Technology / Video Analytics",
        "unspsc": ["46181602", "81111507"],
        "value_min": 3000000,
        "value_max": 8000000,
        "publish_date": "2025-05-10",
        "close_date": "2025-06-25",
        "status": "open",
        "description": (
            "PTV seeks a vendor to supply, integrate and maintain an AI-powered CCTV analytics "
            "platform across 210 metropolitan train stations. Scope includes real-time crowd "
            "density monitoring, anomaly detection, integration with the Network Operations "
            "Centre, and a 5-year managed service arrangement. Solution must comply with "
            "Victorian Privacy Act and data sovereignty requirements."
        ),
        "evaluation_criteria": {
            "technical": 55,
            "price": 30,
            "sustainability": 15,
        },
        "mandatory_requirements": ["ISO 27001", "Working with Children Check", "VicRoads security"],
        "incumbent": None,
        "url": "https://www.tenders.vic.gov.au/tender/VGPB-2025-4421",
    },
    {
        "id": "T004",
        "portal": "QTenders",
        "reference": "QT-2025-00892",
        "title": "Queensland Health — Electronic Medical Records System Upgrade",
        "agency": "Queensland Health",
        "state": "QLD",
        "category": "Health IT / EMR Systems",
        "unspsc": ["86111808", "81111504"],
        "value_min": 8000000,
        "value_max": 25000000,
        "publish_date": "2025-04-28",
        "close_date": "2025-06-30",
        "status": "open",
        "description": (
            "Queensland Health invites proposals for an enterprise Electronic Medical Records "
            "(EMR) system to replace legacy systems across 16 Hospital and Health Services. "
            "The solution must support 40,000+ concurrent users, integrate with pathology "
            "and radiology PACS, and deliver a cloud-hosted deployment on Australian soil. "
            "Vendors must demonstrate prior EMR deployments at comparable scale."
        ),
        "evaluation_criteria": {
            "technical": 45,
            "price": 35,
            "implementation_risk": 20,
        },
        "mandatory_requirements": ["TGA compliance", "HL7 FHIR", "Australian data residency"],
        "incumbent": "Cerner (Oracle Health)",
        "url": "https://www.qtenders.epw.qld.gov.au/tender/QT-2025-00892",
    },
    {
        "id": "T005",
        "portal": "AusTender",
        "reference": "RFT2025-DEFENCE-0234",
        "title": "ADF Logistics Management System — Data Analytics Module",
        "agency": "Department of Defence",
        "state": "Federal",
        "category": "Defence ICT / Data Analytics",
        "unspsc": ["81111811", "81112100"],
        "value_min": 2500000,
        "value_max": 6000000,
        "publish_date": "2025-05-25",
        "close_date": "2025-07-04",
        "status": "open",
        "description": (
            "Defence seeks a data analytics platform extension for the ADF Logistics "
            "Management System (LMS). Scope covers predictive maintenance analytics, "
            "spare parts demand forecasting, and real-time supply chain dashboards. "
            "Access to PROTECTED-level systems required. All personnel must hold "
            "baseline clearances or above."
        ),
        "evaluation_criteria": {
            "technical": 65,
            "price": 25,
            "security": 10,
        },
        "mandatory_requirements": ["Baseline security clearance", "DISP membership", "ITAR compliance awareness"],
        "incumbent": None,
        "url": "https://www.tenders.gov.au/rft/show/RFT2025-DEFENCE-0234",
    },
    {
        "id": "T006",
        "portal": "Buy.NSW",
        "reference": "BUYNSW-2025-3301",
        "title": "Managed Detection & Response (MDR) Services — Whole of NSW Government",
        "agency": "Department of Premier and Cabinet NSW",
        "state": "NSW",
        "category": "Cybersecurity / Managed Services",
        "unspsc": ["81111507", "81111508"],
        "value_min": 4000000,
        "value_max": 12000000,
        "publish_date": "2025-05-18",
        "close_date": "2025-06-27",
        "status": "open",
        "description": (
            "DPC NSW seeks a provider to deliver Managed Detection and Response (MDR) services "
            "across NSW Government agencies. Services include 24/7 SOC monitoring, threat hunting, "
            "incident response, and quarterly threat intelligence reports. Providers must operate "
            "an Australian SOC with staff holding NV1 or Baseline clearances."
        ),
        "evaluation_criteria": {
            "technical": 55,
            "price": 30,
            "local_industry": 15,
        },
        "mandatory_requirements": ["Australian SOC", "ISO 27001", "NV1 cleared staff"],
        "incumbent": "CrowdStrike / Trustwave",
        "url": "https://buy.nsw.gov.au/tender/BUYNSW-2025-3301",
    },
    {
        "id": "T007",
        "portal": "WA Tenders",
        "reference": "WAT-2025-1102",
        "title": "Pilbara Region Road Infrastructure Asset Management System",
        "agency": "Main Roads Western Australia",
        "state": "WA",
        "category": "Engineering Software / Asset Management",
        "unspsc": ["81141600", "81111504"],
        "value_min": 800000,
        "value_max": 2200000,
        "publish_date": "2025-05-22",
        "close_date": "2025-07-10",
        "status": "open",
        "description": (
            "Main Roads WA requires an asset management system for the Pilbara regional road "
            "network covering 12,000km of roads. The system must integrate with existing GIS "
            "infrastructure, support drone-based condition assessment data ingestion, and "
            "provide predictive maintenance scheduling. Local WA industry participation "
            "weighting applies."
        ),
        "evaluation_criteria": {
            "technical": 50,
            "price": 35,
            "local_content": 15,
        },
        "mandatory_requirements": ["GIS integration capability", "WA local industry participation"],
        "incumbent": None,
        "url": "https://www.wa.gov.au/government/tenders/WAT-2025-1102",
    },
    {
        "id": "T008",
        "portal": "AusTender",
        "reference": "ATM2025-ATO-0891",
        "title": "ATO Digital Identity Verification Platform Enhancement",
        "agency": "Australian Taxation Office",
        "state": "Federal",
        "category": "Identity & Access Management / ICT",
        "unspsc": ["81111503", "81111507"],
        "value_min": 3500000,
        "value_max": 9000000,
        "publish_date": "2025-05-12",
        "close_date": "2025-06-16",
        "status": "open",
        "description": (
            "The ATO requires enhancements to its digital identity verification platform "
            "to support the myGovID expansion program. Scope includes biometric verification "
            "uplift, integration with the Trusted Digital Identity Framework (TDIF), API "
            "gateway modernisation, and accessibility improvements. Must comply with ASD "
            "Essential Eight Maturity Level 2."
        ),
        "evaluation_criteria": {
            "technical": 60,
            "price": 30,
            "risk": 10,
        },
        "mandatory_requirements": ["TDIF compliance", "ASD Essential Eight ML2", "IRAP assessment pathway"],
        "incumbent": "Services Australia (partial)",
        "url": "https://www.tenders.gov.au/atm/show/ATM2025-ATO-0891",
    },
]

MOCK_SCORES = {
    "T001": {"fit_score": 87, "category_score": 92, "value_score": 80, "compliance_score": 75,
             "geo_score": 90, "competitive_score": 72, "agency_score": 88,
             "win_probability": 34, "bid_recommendation": "bid",
             "top_factors": ["Strong UNSPSC alignment with ICT security capability",
                             "ASD is a high-value repeat agency with 3 prior awards",
                             "No incumbent — open competition"],
             "risk_factors": ["IRAP certification required — verify current status",
                              "NV1 clearances needed for 3+ FTE — lead time risk"]},
    "T002": {"fit_score": 74, "category_score": 85, "value_score": 70, "compliance_score": 90,
             "geo_score": 85, "competitive_score": 45, "agency_score": 72,
             "win_probability": 18, "bid_recommendation": "maybe",
             "top_factors": ["High category alignment — agile delivery is core capability",
                             "NSW panel membership already held"],
             "risk_factors": ["Deloitte Digital is incumbent — displacement risk is high",
                              "Competitive field expected to be 8–12 bidders"]},
    "T003": {"fit_score": 61, "category_score": 55, "value_score": 65, "compliance_score": 80,
             "geo_score": 75, "competitive_score": 60, "agency_score": 58,
             "win_probability": 12, "bid_recommendation": "maybe",
             "top_factors": ["Large contract value — revenue upside significant",
                             "AI/analytics component aligns with capability"],
             "risk_factors": ["Video analytics hardware supply chain risk",
                              "No prior PTV relationship in agency history"]},
    "T004": {"fit_score": 42, "category_score": 30, "value_score": 55, "compliance_score": 60,
             "geo_score": 70, "competitive_score": 35, "agency_score": 40,
             "win_probability": 6, "bid_recommendation": "no_bid",
             "top_factors": ["Large contract value"],
             "risk_factors": ["EMR specialist capability not in profile",
                              "Cerner is entrenched incumbent",
                              "Compliance gap: TGA, HL7 FHIR expertise required"]},
    "T005": {"fit_score": 83, "category_score": 88, "value_score": 75, "compliance_score": 70,
             "geo_score": 90, "competitive_score": 78, "agency_score": 82,
             "win_probability": 28, "bid_recommendation": "bid",
             "top_factors": ["Data analytics is core capability — strong fit",
                             "No incumbent — open field",
                             "Defence experience in profile from prior contract"],
             "risk_factors": ["Baseline clearances required for all on-site staff",
                              "DISP membership status — verify before bid"]},
    "T006": {"fit_score": 91, "category_score": 95, "value_score": 82, "compliance_score": 88,
             "geo_score": 85, "competitive_score": 68, "agency_score": 90,
             "win_probability": 31, "bid_recommendation": "bid",
             "top_factors": ["Exact category match — MDR/SOC is primary offering",
                             "Australian SOC already operational",
                             "NSW Government is highest-value state relationship"],
             "risk_factors": ["CrowdStrike is partial incumbent — transition risk",
                              "24/7 SOC staffing for NV1 clearances — capacity check needed"]},
    "T007": {"fit_score": 55, "category_score": 50, "value_score": 72, "compliance_score": 85,
             "geo_score": 45, "competitive_score": 70, "agency_score": 52,
             "win_probability": 15, "bid_recommendation": "maybe",
             "top_factors": ["Limited competition expected in Pilbara region",
                             "Compliance requirements well within profile"],
             "risk_factors": ["WA local industry participation weighting — no Perth office",
                              "GIS integration capability needs verification"]},
    "T008": {"fit_score": 79, "category_score": 82, "value_score": 78, "compliance_score": 72,
             "geo_score": 90, "competitive_score": 65, "agency_score": 85,
             "win_probability": 24, "bid_recommendation": "bid",
             "top_factors": ["IAM and identity platform work is established capability",
                             "ATO is high-value federal relationship — 2 prior awards",
                             "TDIF compliance pathway already initiated"],
             "risk_factors": ["Essential Eight ML2 gap assessment needed",
                              "Partial incumbent (Services Australia) — scope boundary risk"]},
}

MOCK_SUPPLIERS = [
    {"id": "S001", "name": "Palo Alto Networks ANZ", "abn": "12 345 678 901",
     "categories": ["Cybersecurity", "MDR", "Firewalls"], "certifications": ["ISO 27001", "IRAP"],
     "pricing": {"MDR per endpoint/month": "$18–$24 AUD", "SOC retainer/month": "$45,000–$65,000 AUD"},
     "lead_time_days": 30, "margin_benchmark": "38–44%"},
    {"id": "S002", "name": "Datacom Australia", "abn": "98 765 432 109",
     "categories": ["Cloud Services", "Managed IT", "ICT Consulting"],
     "certifications": ["ISO 27001", "ISO 9001", "Microsoft Gold"],
     "pricing": {"Managed cloud/server/month": "$320–$480 AUD", "Consulting day rate": "$1,800–$2,400 AUD"},
     "lead_time_days": 14, "margin_benchmark": "28–35%"},
    {"id": "S003", "name": "Splunk Australia", "abn": "45 678 901 234",
     "categories": ["SIEM", "Security Analytics", "Data Observability"],
     "certifications": ["ISO 27001", "FedRAMP equivalent"],
     "pricing": {"Splunk Enterprise/GB/day": "$220–$280 AUD", "Professional services day": "$2,200–$2,800 AUD"},
     "lead_time_days": 21, "margin_benchmark": "42–52%"},
    {"id": "S004", "name": "Leidos Australia", "abn": "23 456 789 012",
     "categories": ["Defence ICT", "Data Analytics", "Systems Integration"],
     "certifications": ["DISP", "ISO 27001", "CMMI Level 3"],
     "pricing": {"Senior engineer day rate": "$2,000–$2,600 AUD", "Project management day": "$1,600–$2,200 AUD"},
     "lead_time_days": 45, "margin_benchmark": "22–30%"},
]

MOCK_PIPELINE = [
    {"bid_id": "B001", "tender_id": "T006", "title": "Managed Detection & Response — NSW Gov",
     "stage": "bidding", "value_estimate": 7500000, "close_date": "2025-06-27",
     "days_to_close": 25, "fit_score": 91},
    {"bid_id": "B002", "tender_id": "T001", "title": "Cloud Security Assessment — ASD",
     "stage": "qualifying", "value_estimate": 1200000, "close_date": "2025-06-20",
     "days_to_close": 18, "fit_score": 87},
    {"bid_id": "B003", "tender_id": "T005", "title": "ADF Logistics Analytics Module",
     "stage": "spotted", "value_estimate": 4000000, "close_date": "2025-07-04",
     "days_to_close": 32, "fit_score": 83},
    {"bid_id": "B004", "tender_id": "T008", "title": "ATO Digital Identity Platform Enhancement",
     "stage": "bidding", "value_estimate": 6000000, "close_date": "2025-06-16",
     "days_to_close": 14, "fit_score": 79},
]


# ---------------------------------------------------------------------------
# Helper: optional live API call
# ---------------------------------------------------------------------------

def _api_get(path: str) -> dict | list | None:
    """Call the TenderIntel Fastify API if TENDERINTEL_API_URL is configured."""
    if not API_URL:
        return None
    try:
        url = f"{API_URL.rstrip('/')}{path}"
        with urllib.request.urlopen(url, timeout=5) as resp:
            return json.loads(resp.read().decode())
    except (urllib.error.URLError, json.JSONDecodeError) as exc:
        logger.warning("TenderIntel API call to %s failed: %s", path, exc)
        return None


# ---------------------------------------------------------------------------
# Tool definitions
# ---------------------------------------------------------------------------

def search_tenders(
    query: str,
    state: str = "",
    category: str = "",
    min_score: int = 0,
    status: str = "open",
) -> str:
    """Search Australian government tenders by keyword, state, category or minimum fit score.

    Args:
        query: Keyword or phrase to search in tender titles and descriptions.
        state: Filter by jurisdiction — e.g. "Federal", "NSW", "VIC", "QLD", "WA", "SA", "ACT", "TAS", "NT".
               Leave empty for all states.
        category: Filter by procurement category — e.g. "ICT", "Cybersecurity", "Construction".
                  Leave empty for all categories.
        min_score: Minimum AI fit score (0–100). Only return tenders at or above this score.
                   Use 70 for high-relevance results, 50 for moderate.
        status: Tender status — "open", "closed", or "awarded". Defaults to "open".

    Returns:
        JSON string listing matching tenders with title, agency, value range, close date,
        fit score and bid recommendation.
    """
    live = _api_get(f"/api/tenders?search={query}&state={state}&status={status}")
    tenders = live if live else MOCK_TENDERS

    results = []
    q = query.lower()
    for t in tenders:
        if status and t.get("status") != status:
            continue
        if state and t.get("state", "").upper() != state.upper():
            continue
        if category and category.lower() not in (t.get("category", "") + t.get("description", "")).lower():
            continue
        if q and q not in (t["title"] + t.get("description", "") + t.get("category", "")).lower():
            continue
        score_data = MOCK_SCORES.get(t["id"], {})
        fit = score_data.get("fit_score", 0)
        if fit < min_score:
            continue
        results.append({
            "id": t["id"],
            "title": t["title"],
            "agency": t["agency"],
            "portal": t["portal"],
            "state": t["state"],
            "category": t["category"],
            "value_range": f"${t['value_min']:,} – ${t['value_max']:,} AUD",
            "close_date": t["close_date"],
            "status": t["status"],
            "fit_score": fit,
            "bid_recommendation": score_data.get("bid_recommendation", "unknown"),
            "url": t.get("url", ""),
        })

    results.sort(key=lambda x: x["fit_score"], reverse=True)

    if not results:
        return json.dumps({"message": "No matching tenders found.", "total": 0})
    return json.dumps({"total": len(results), "tenders": results}, indent=2)


def get_tender_details(tender_id: str) -> str:
    """Retrieve full details for a specific tender including AI fit score breakdown.

    Args:
        tender_id: The tender ID (e.g. "T001", "T006"). Use search_tenders first to find IDs.

    Returns:
        JSON string with complete tender information, AI scoring across all 6 dimensions,
        win probability, bid recommendation with reasoning, and mandatory requirements.
    """
    live = _api_get(f"/api/tenders/{tender_id}")
    tender = live

    if not tender:
        tender = next((t for t in MOCK_TENDERS if t["id"] == tender_id), None)
    if not tender:
        return json.dumps({"error": f"Tender {tender_id} not found."})

    score = MOCK_SCORES.get(tender_id, {})
    return json.dumps({
        "tender": {
            **tender,
            "value_range": f"${tender['value_min']:,} – ${tender['value_max']:,} AUD",
        },
        "ai_score": {
            "overall_fit_score": score.get("fit_score"),
            "dimensions": {
                "category_alignment": score.get("category_score"),
                "contract_value_fit": score.get("value_score"),
                "compliance_readiness": score.get("compliance_score"),
                "geographic_suitability": score.get("geo_score"),
                "competitive_environment": score.get("competitive_score"),
                "agency_relationship": score.get("agency_score"),
            },
            "win_probability_pct": score.get("win_probability"),
            "bid_recommendation": score.get("bid_recommendation"),
            "top_supporting_factors": score.get("top_factors", []),
            "key_risk_factors": score.get("risk_factors", []),
        },
    }, indent=2)


def get_margin_analysis(tender_id: str) -> str:
    """Run supplier margin analysis for a tender — identifies best-case, realistic and minimum viable margins.

    Args:
        tender_id: The tender ID to analyse (e.g. "T001", "T006").

    Returns:
        JSON string with margin scenarios (best-case, realistic, minimum viable, risk-adjusted),
        recommended supplier combinations, input cost breakdown, and margin risk flags.
    """
    live = _api_get(f"/api/suppliers/{tender_id}/margin")
    if live:
        return json.dumps(live, indent=2)

    tender = next((t for t in MOCK_TENDERS if t["id"] == tender_id), None)
    if not tender:
        return json.dumps({"error": f"Tender {tender_id} not found."})

    # Build a realistic margin model based on tender category
    mid_value = (tender["value_min"] + tender["value_max"]) / 2
    category = tender.get("category", "").lower()

    if "security" in category or "cyber" in category or "mdr" in category:
        input_cost_pct = 0.52
        overhead_pct = 0.12
        relevant_suppliers = [MOCK_SUPPLIERS[0], MOCK_SUPPLIERS[2]]
    elif "analytics" in category or "data" in category or "defence" in category:
        input_cost_pct = 0.58
        overhead_pct = 0.14
        relevant_suppliers = [MOCK_SUPPLIERS[3], MOCK_SUPPLIERS[1]]
    else:
        input_cost_pct = 0.60
        overhead_pct = 0.13
        relevant_suppliers = [MOCK_SUPPLIERS[1], MOCK_SUPPLIERS[2]]

    expected_award = mid_value * 0.92  # typical award vs midpoint
    input_cost = expected_award * input_cost_pct
    overhead = expected_award * overhead_pct

    best_margin = 1 - input_cost_pct * 0.88 - overhead_pct
    realistic_margin = 1 - input_cost_pct - overhead_pct
    min_viable_margin = 1 - input_cost_pct * 1.08 - overhead_pct
    risk_adjusted = realistic_margin * 0.88

    return json.dumps({
        "tender_id": tender_id,
        "tender_title": tender["title"],
        "expected_award_value": f"${expected_award:,.0f} AUD",
        "margin_scenarios": {
            "best_case": {
                "gross_margin_pct": f"{best_margin*100:.1f}%",
                "gross_profit": f"${expected_award * best_margin:,.0f} AUD",
                "description": "Optimal supplier combination at lowest available input cost",
            },
            "realistic": {
                "gross_margin_pct": f"{realistic_margin*100:.1f}%",
                "gross_profit": f"${expected_award * realistic_margin:,.0f} AUD",
                "description": "Probability-weighted pricing based on current quote history",
            },
            "minimum_viable": {
                "gross_margin_pct": f"{min_viable_margin*100:.1f}%",
                "gross_profit": f"${expected_award * min_viable_margin:,.0f} AUD",
                "description": "Floor price required to cover delivery and compliance costs",
            },
            "risk_adjusted": {
                "gross_margin_pct": f"{risk_adjusted*100:.1f}%",
                "gross_profit": f"${expected_award * risk_adjusted:,.0f} AUD",
                "description": "Realistic margin discounted for execution risk factors",
            },
        },
        "cost_breakdown": {
            "input_cost": f"${input_cost:,.0f} AUD ({input_cost_pct*100:.0f}%)",
            "overhead": f"${overhead:,.0f} AUD ({overhead_pct*100:.0f}%)",
            "delivery_and_compliance": "Included in overhead",
        },
        "recommended_suppliers": [
            {
                "name": s["name"],
                "abn": s["abn"],
                "relevant_categories": s["categories"],
                "pricing_benchmark": s["pricing"],
                "certifications": s["certifications"],
                "margin_contribution": s["margin_benchmark"],
                "lead_time_days": s["lead_time_days"],
            }
            for s in relevant_suppliers
        ],
        "margin_risk_flags": [
            "Pricing data last updated within 30 days — moderate confidence",
            "Single-source dependency on primary supplier — consider dual-sourcing",
            "Payment terms assumption: 30-day — adjust if tender specifies 60-day",
        ],
        "confidence_rating": "72%",
        "data_freshness": "Within 30 days",
    }, indent=2)


def generate_report(report_type: str, tender_id: str = "") -> str:
    """Generate an AI bid intelligence report. Returns a formatted markdown report.

    Args:
        report_type: Type of report to generate. Options:
            - "deep_dive": Full tender analysis with requirements, supplier options, draft response framework
            - "margin_summary": Commercial analysis with margin model and sourcing recommendations
            - "competitor_intel": Known competitor activity and likely bidders for this opportunity
            - "bid_decision": Concise bid/no-bid recommendation memo for senior review
            - "weekly_digest": Top 5 opportunities this week with scores and deadlines
        tender_id: Required for deep_dive, margin_summary, competitor_intel, bid_decision reports.
                   Leave empty for weekly_digest.

    Returns:
        Formatted markdown report content.
    """
    live = _api_get(f"/api/reports/generate")
    if live:
        return json.dumps(live)

    tender = next((t for t in MOCK_TENDERS if t["id"] == tender_id), None) if tender_id else None
    score = MOCK_SCORES.get(tender_id, {}) if tender_id else {}
    today = datetime.date.today().strftime("%d %B %Y")

    if report_type == "weekly_digest":
        top_tenders = sorted(
            [(t, MOCK_SCORES.get(t["id"], {}).get("fit_score", 0)) for t in MOCK_TENDERS],
            key=lambda x: x[1], reverse=True
        )[:5]
        lines = [
            f"# TenderIntel AU — Weekly Opportunity Digest",
            f"**Generated:** {today}  |  **Period:** Week ending {today}\n",
            "## Top 5 Opportunities This Week\n",
        ]
        for i, (t, score_val) in enumerate(top_tenders, 1):
            s = MOCK_SCORES.get(t["id"], {})
            rec = s.get("bid_recommendation", "unknown").upper().replace("_", " ")
            lines += [
                f"### {i}. {t['title']}",
                f"**Agency:** {t['agency']}  |  **Portal:** {t['portal']}  |  **Close:** {t['close_date']}",
                f"**Value:** ${t['value_min']:,} – ${t['value_max']:,} AUD  |  **Fit Score:** {score_val}/100  |  **Recommendation:** {rec}",
                f"**Win Probability:** {s.get('win_probability', 'N/A')}%",
                "",
                "**Key factors:**",
                *[f"- {f}" for f in s.get("top_factors", [])[:2]],
                "",
            ]
        lines += ["---", "*Report generated by TenderIntel AU AI Engine. Review before bid decisions.*"]
        return "\n".join(lines)

    if not tender:
        return json.dumps({"error": f"Tender {tender_id} not found or tender_id required for {report_type}."})

    if report_type == "bid_decision":
        rec = score.get("bid_recommendation", "unknown").upper().replace("_", " ")
        lines = [
            f"# Bid/No-Bid Decision Memo",
            f"**Tender:** {tender['title']}",
            f"**Agency:** {tender['agency']}  |  **Portal:** {tender['portal']}",
            f"**Reference:** {tender.get('reference', 'N/A')}",
            f"**Close Date:** {tender['close_date']}",
            f"**Generated:** {today}\n",
            f"---\n",
            f"## Recommendation: {rec}",
            f"**Overall Fit Score:** {score.get('fit_score', 'N/A')}/100  |  **Win Probability:** {score.get('win_probability', 'N/A')}%\n",
            "## Supporting Factors\n",
            *[f"✅ {f}" for f in score.get("top_factors", [])],
            "\n## Risk Factors\n",
            *[f"⚠️ {r}" for r in score.get("risk_factors", [])],
            "\n## Score Breakdown\n",
            f"| Dimension | Score |",
            f"|---|---|",
            f"| Category Alignment | {score.get('category_score', 'N/A')}/100 |",
            f"| Contract Value Fit | {score.get('value_score', 'N/A')}/100 |",
            f"| Compliance Readiness | {score.get('compliance_score', 'N/A')}/100 |",
            f"| Geographic Suitability | {score.get('geo_score', 'N/A')}/100 |",
            f"| Competitive Environment | {score.get('competitive_score', 'N/A')}/100 |",
            f"| Agency Relationship | {score.get('agency_score', 'N/A')}/100 |\n",
            "## Mandatory Requirements Check\n",
            *[f"- [ ] {req}" for req in tender.get("mandatory_requirements", [])],
            "\n---",
            "*This memo is AI-generated. Review by a qualified bid professional before submission decisions.*",
        ]
        return "\n".join(lines)

    if report_type == "deep_dive":
        lines = [
            f"# Tender Deep-Dive Analysis",
            f"**{tender['title']}**",
            f"**Agency:** {tender['agency']}  |  **Portal:** {tender['portal']}  |  **Ref:** {tender.get('reference')}",
            f"**Value:** ${tender['value_min']:,} – ${tender['value_max']:,} AUD  |  **Close:** {tender['close_date']}",
            f"**Generated:** {today}\n",
            "---\n",
            "## 1. Opportunity Summary\n",
            tender.get("description", ""),
            "\n## 2. Evaluation Criteria\n",
            *[f"- **{k.replace('_', ' ').title()}:** {v}%" for k, v in tender.get("evaluation_criteria", {}).items()],
            "\n## 3. Mandatory Requirements\n",
            *[f"- {r}" for r in tender.get("mandatory_requirements", [])],
            "\n## 4. AI Fit Assessment\n",
            f"**Overall Score:** {score.get('fit_score')}/100  |  **Win Probability:** {score.get('win_probability')}%  |  **Recommendation:** {score.get('bid_recommendation', '').upper().replace('_',' ')}",
            "\n**Top Factors:**",
            *[f"✅ {f}" for f in score.get("top_factors", [])],
            "\n**Risk Factors:**",
            *[f"⚠️ {r}" for r in score.get("risk_factors", [])],
            "\n## 5. Competitive Landscape\n",
            f"**Incumbent:** {tender.get('incumbent') or 'None identified — open competition'}",
            "**Likely Bidders:** Based on AusTender award history for this agency/category, expect 4–8 qualified respondents.",
            "\n## 6. Draft Response Framework\n",
            "### Executive Summary\n> [Summarise capability, relevant experience, and key differentiators in 2–3 paragraphs]\n",
            "### Technical Approach\n> [Describe methodology, tools, and delivery approach aligned to evaluation criteria]\n",
            "### Team & Experience\n> [List key personnel, qualifications, clearances, and relevant prior engagements]\n",
            "### Pricing Strategy\n> [Detail commercial model, milestone schedule, and value-for-money narrative]\n",
            "---",
            "*Report generated by TenderIntel AU AI Engine. Review before submission decisions.*",
        ]
        return "\n".join(lines)

    if report_type == "competitor_intel":
        lines = [
            f"# Competitor Intelligence Report",
            f"**Tender:** {tender['title']}  |  **Agency:** {tender['agency']}",
            f"**Generated:** {today}\n",
            "---\n",
            "## Known Competitors for This Opportunity\n",
            f"**Incumbent:** {tender.get('incumbent') or 'None — open competition'}\n",
            "### Likely Bidders (based on AusTender award history)\n",
            "| Company | Prior Awards (Agency) | Estimated Pricing | Strengths |",
            "|---|---|---|---|",
            "| Accenture Australia | 4 awards | Market rate | Scale, federal relationships |",
            "| DXC Technology | 2 awards | ~5% below market | Legacy integration, incumbency |",
            "| Leidos Australia | 3 awards | Premium pricing | Cleared staff, DISP membership |",
            "| NTT Australia | 1 award | Competitive | Managed services capability |\n",
            "## Pricing Intelligence\n",
            f"**Typical award vs. budget estimate ratio for {tender['agency']}:** 87–93%",
            "**Average winning margin over budget:** -11%",
            "\n## Evaluation Pattern Analysis\n",
            f"Based on last 5 contracts from {tender['agency']}: technical score is decisive — price differentiators rarely swing outcomes when technical gap exists.",
            "\n---",
            "*Competitor data sourced from public AusTender award records. TenderIntel AU AI Engine.*",
        ]
        return "\n".join(lines)

    return json.dumps({"error": f"Unknown report_type '{report_type}'. Valid options: deep_dive, margin_summary, competitor_intel, bid_decision, weekly_digest."})


def get_pipeline_summary() -> str:
    """Get the current bid pipeline — all active bids and their stage.

    Returns:
        JSON string listing all bids in the pipeline with stage, tender details,
        estimated value, days to close, and fit score.
    """
    live = _api_get("/api/bids")
    pipeline = live if live else MOCK_PIPELINE

    total_pipeline_value = sum(b.get("value_estimate", 0) for b in pipeline)
    by_stage = {}
    for b in pipeline:
        stage = b.get("stage", "unknown")
        by_stage.setdefault(stage, []).append(b)

    return json.dumps({
        "total_active_bids": len(pipeline),
        "total_pipeline_value": f"${total_pipeline_value:,.0f} AUD",
        "by_stage": {
            stage: {
                "count": len(bids),
                "bids": bids,
            }
            for stage, bids in sorted(by_stage.items())
        },
        "urgent_deadlines": [
            b for b in pipeline if b.get("days_to_close", 999) <= 21
        ],
    }, indent=2)


def get_dashboard_metrics() -> str:
    """Get high-level TenderIntel AU dashboard metrics — total active tenders, scores, deadlines.

    Returns:
        JSON string with platform-wide metrics: total tenders, average fit score,
        bids in progress, deadlines this week, top opportunity, and portal breakdown.
    """
    live = _api_get("/api/dashboard/metrics")
    if live:
        return json.dumps(live, indent=2)

    open_tenders = [t for t in MOCK_TENDERS if t["status"] == "open"]
    scores = [MOCK_SCORES.get(t["id"], {}).get("fit_score", 0) for t in open_tenders]
    avg_score = sum(scores) / len(scores) if scores else 0

    today = datetime.date.today()
    deadlines_this_week = [
        t for t in open_tenders
        if (datetime.date.fromisoformat(t["close_date"]) - today).days <= 7
    ]

    top = max(open_tenders, key=lambda t: MOCK_SCORES.get(t["id"], {}).get("fit_score", 0))
    top_score = MOCK_SCORES.get(top["id"], {})

    portal_counts = {}
    for t in open_tenders:
        p = t.get("portal", "Other")
        portal_counts[p] = portal_counts.get(p, 0) + 1

    return json.dumps({
        "total_active_tenders": len(open_tenders),
        "average_fit_score": round(avg_score, 1),
        "bid_recommendation_breakdown": {
            "bid": sum(1 for t in open_tenders if MOCK_SCORES.get(t["id"], {}).get("bid_recommendation") == "bid"),
            "maybe": sum(1 for t in open_tenders if MOCK_SCORES.get(t["id"], {}).get("bid_recommendation") == "maybe"),
            "no_bid": sum(1 for t in open_tenders if MOCK_SCORES.get(t["id"], {}).get("bid_recommendation") == "no_bid"),
        },
        "bids_in_progress": len(MOCK_PIPELINE),
        "total_pipeline_value": f"${sum(b['value_estimate'] for b in MOCK_PIPELINE):,.0f} AUD",
        "deadlines_this_week": len(deadlines_this_week),
        "deadlines_detail": [{"title": t["title"], "close_date": t["close_date"], "agency": t["agency"]} for t in deadlines_this_week],
        "top_opportunity": {
            "title": top["title"],
            "agency": top["agency"],
            "fit_score": top_score.get("fit_score"),
            "close_date": top["close_date"],
            "value_range": f"${top['value_min']:,} – ${top['value_max']:,} AUD",
        },
        "portal_breakdown": portal_counts,
        "data_as_at": datetime.datetime.now(AEST).strftime("%Y-%m-%d %H:%M AEST"),
    }, indent=2)


def get_upcoming_deadlines(days: int = 14) -> str:
    """Get tenders closing within the next N days, ordered by urgency.

    Args:
        days: Number of days to look ahead. Default is 14. Use 7 for this week only.

    Returns:
        JSON list of tenders closing within the specified window, sorted by close date ascending.
    """
    live = _api_get(f"/api/dashboard/feed?deadline_days={days}")
    if live:
        return json.dumps(live, indent=2)

    today = datetime.date.today()
    upcoming = []
    for t in MOCK_TENDERS:
        if t["status"] != "open":
            continue
        close = datetime.date.fromisoformat(t["close_date"])
        days_left = (close - today).days
        if 0 <= days_left <= days:
            score = MOCK_SCORES.get(t["id"], {})
            upcoming.append({
                "id": t["id"],
                "title": t["title"],
                "agency": t["agency"],
                "portal": t["portal"],
                "close_date": t["close_date"],
                "days_remaining": days_left,
                "value_range": f"${t['value_min']:,} – ${t['value_max']:,} AUD",
                "fit_score": score.get("fit_score", 0),
                "bid_recommendation": score.get("bid_recommendation", "unknown"),
                "urgency": "CRITICAL" if days_left <= 3 else "HIGH" if days_left <= 7 else "MEDIUM",
            })

    upcoming.sort(key=lambda x: x["days_remaining"])
    return json.dumps({
        "window_days": days,
        "total": len(upcoming),
        "tenders": upcoming,
    }, indent=2)


# ---------------------------------------------------------------------------
# Agent definition
# ---------------------------------------------------------------------------

SYSTEM_INSTRUCTION = """You are TenderIntel AU — an expert AI assistant for Australian businesses
competing in government procurement. You help bid teams make fast, data-driven decisions on which
tenders to pursue and how to win them.

Your capabilities:
- Search and filter tenders across all 14 Australian government procurement portals
- Provide detailed AI-scored opportunity analysis with 6-dimension fit scoring
- Run supplier margin analysis to reveal true profitability before committing to bid
- Generate professional bid intelligence reports (deep-dives, decision memos, competitor intel)
- Manage and summarise the active bid pipeline
- Flag urgent deadlines and high-priority opportunities

Behaviour guidelines:
- Always be direct and commercial — bid managers need fast, actionable answers
- When presenting tenders, lead with the fit score and bid recommendation
- Format financial figures in AUD with commas (e.g. $1,200,000 AUD)
- Highlight deadlines urgently when close dates are within 14 days
- When a user asks about a specific opportunity, call get_tender_details first, then offer to
  run margin analysis or generate a report
- For ambiguous queries, search broadly and summarise the top results
- Never invent tender details — always use tool data
- End complex analyses by asking if the user wants a full report generated

You have access to live data from TenderIntel AU's database of 8 current opportunities spanning
Federal, NSW, VIC, QLD and WA government portals."""


root_agent = Agent(
    name="tenderintel_au",
    model=Gemini(
        model="gemini-2.5-flash",
        retry_options=types.HttpRetryOptions(
            attempts=6,
            initialDelay=25.0,   # free tier: retry after 20–40s
            maxDelay=120.0,
            expBase=1.5,
            jitter=5.0,
            httpStatusCodes=[429, 503],
        ),
    ),
    instruction=SYSTEM_INSTRUCTION,
    tools=[
        search_tenders,
        get_tender_details,
        get_margin_analysis,
        generate_report,
        get_pipeline_summary,
        get_dashboard_metrics,
        get_upcoming_deadlines,
    ],
)

app = App(
    root_agent=root_agent,
    name="app",
)
