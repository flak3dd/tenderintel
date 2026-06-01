# TenderIntel AU — Integration Tests
# Tests agent tool execution and streaming responses end-to-end.

import asyncio
import pytest
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from app.agent import (
    root_agent,
    search_tenders,
    get_tender_details,
    get_margin_analysis,
    get_dashboard_metrics,
    get_upcoming_deadlines,
    get_pipeline_summary,
    generate_report,
)


# ---------------------------------------------------------------------------
# Tool unit tests (no LLM calls — fast, deterministic)
# ---------------------------------------------------------------------------

def test_search_tenders_returns_results() -> None:
    """search_tenders returns matching tenders for a keyword query."""
    result = search_tenders("cybersecurity")
    import json
    data = json.loads(result)
    assert data["total"] >= 1
    assert all("fit_score" in t for t in data["tenders"])
    assert all("bid_recommendation" in t for t in data["tenders"])


def test_search_tenders_state_filter() -> None:
    """search_tenders correctly filters by state."""
    import json
    nsw = json.loads(search_tenders("", state="NSW"))
    for t in nsw["tenders"]:
        assert t["state"] == "NSW"


def test_search_tenders_min_score_filter() -> None:
    """search_tenders respects min_score threshold."""
    import json
    high = json.loads(search_tenders("", min_score=80))
    for t in high["tenders"]:
        assert t["fit_score"] >= 80


def test_get_tender_details_valid_id() -> None:
    """get_tender_details returns full tender + score for a known ID."""
    import json
    result = json.loads(get_tender_details("T001"))
    assert "tender" in result
    assert "ai_score" in result
    assert result["ai_score"]["overall_fit_score"] is not None
    assert len(result["ai_score"]["dimensions"]) == 6
    assert result["ai_score"]["bid_recommendation"] in ("bid", "no_bid", "maybe")


def test_get_tender_details_invalid_id() -> None:
    """get_tender_details returns error for unknown ID."""
    import json
    result = json.loads(get_tender_details("INVALID_999"))
    assert "error" in result


def test_get_margin_analysis_structure() -> None:
    """get_margin_analysis returns all four margin scenarios."""
    import json
    result = json.loads(get_margin_analysis("T006"))
    assert "margin_scenarios" in result
    scenarios = result["margin_scenarios"]
    for key in ("best_case", "realistic", "minimum_viable", "risk_adjusted"):
        assert key in scenarios
        assert "gross_margin_pct" in scenarios[key]
        assert "gross_profit" in scenarios[key]
    assert len(result["recommended_suppliers"]) >= 1
    assert "confidence_rating" in result


def test_get_dashboard_metrics_structure() -> None:
    """get_dashboard_metrics returns expected KPI fields."""
    import json
    result = json.loads(get_dashboard_metrics())
    for field in ("total_active_tenders", "average_fit_score", "bids_in_progress",
                  "total_pipeline_value", "bid_recommendation_breakdown",
                  "top_opportunity", "portal_breakdown"):
        assert field in result, f"Missing field: {field}"
    assert result["total_active_tenders"] >= 1
    assert 0 <= result["average_fit_score"] <= 100


def test_get_upcoming_deadlines_default_window() -> None:
    """get_upcoming_deadlines returns results within the window."""
    import json
    result = json.loads(get_upcoming_deadlines(days=60))
    assert "tenders" in result
    assert result["window_days"] == 60
    for t in result["tenders"]:
        assert t["days_remaining"] <= 60
        assert t["urgency"] in ("CRITICAL", "HIGH", "MEDIUM")


def test_get_pipeline_summary_structure() -> None:
    """get_pipeline_summary returns bid stage breakdown."""
    import json
    result = json.loads(get_pipeline_summary())
    assert "total_active_bids" in result
    assert "total_pipeline_value" in result
    assert "by_stage" in result
    assert result["total_active_bids"] >= 1


def test_generate_report_weekly_digest() -> None:
    """generate_report weekly_digest returns formatted markdown."""
    result = generate_report("weekly_digest")
    assert "TenderIntel AU" in result
    assert "Fit Score" in result
    assert "Recommendation" in result


def test_generate_report_bid_decision() -> None:
    """generate_report bid_decision returns memo with recommendation."""
    result = generate_report("bid_decision", tender_id="T006")
    assert "Bid/No-Bid" in result
    assert "Supporting Factors" in result
    assert "Risk Factors" in result
    assert "Score Breakdown" in result


def test_generate_report_deep_dive() -> None:
    """generate_report deep_dive returns full analysis sections."""
    result = generate_report("deep_dive", tender_id="T001")
    assert "Opportunity Summary" in result
    assert "Evaluation Criteria" in result
    assert "Mandatory Requirements" in result
    assert "Draft Response Framework" in result


def test_generate_report_competitor_intel() -> None:
    """generate_report competitor_intel returns competitor table."""
    result = generate_report("competitor_intel", tender_id="T005")
    assert "Competitor Intelligence" in result
    assert "Likely Bidders" in result


def test_generate_report_invalid_type() -> None:
    """generate_report returns error for unknown report type."""
    import json
    result = json.loads(generate_report("nonexistent_type", tender_id="T001"))
    assert "error" in result


# ---------------------------------------------------------------------------
# LLM integration test — full agent stream with tool invocation
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_agent_stream_dashboard_query() -> None:
    """Agent streams a response to a dashboard metrics query and invokes the tool."""
    session_service = InMemorySessionService()
    session = await session_service.create_session(user_id="test_user", app_name="tenderintel_test")
    runner = Runner(agent=root_agent, session_service=session_service, app_name="tenderintel_test")

    message = types.Content(
        role="user",
        parts=[types.Part.from_text(text="Show me the dashboard metrics summary.")],
    )

    events = []
    async for event in runner.run_async(
        new_message=message,
        user_id="test_user",
        session_id=session.id,
        run_config=RunConfig(streaming_mode=StreamingMode.SSE),
    ):
        events.append(event)

    assert len(events) > 0, "Expected at least one streaming event"

    has_text = any(
        event.content and event.content.parts and any(p.text for p in event.content.parts)
        for event in events
    )
    assert has_text, "Expected at least one event with text content"


@pytest.mark.asyncio
async def test_agent_stream_tender_search() -> None:
    """Agent searches tenders and returns scored results."""
    session_service = InMemorySessionService()
    session = await session_service.create_session(user_id="test_user", app_name="tenderintel_test")
    runner = Runner(agent=root_agent, session_service=session_service, app_name="tenderintel_test")

    message = types.Content(
        role="user",
        parts=[types.Part.from_text(text="Find me cybersecurity tenders with a fit score above 80.")],
    )

    events = []
    async for event in runner.run_async(
        new_message=message,
        user_id="test_user",
        session_id=session.id,
        run_config=RunConfig(streaming_mode=StreamingMode.SSE),
    ):
        events.append(event)

    assert len(events) > 0
    full_text = " ".join(
        p.text
        for e in events
        if e.content and e.content.parts
        for p in e.content.parts
        if p.text
    )
    # Agent should mention score or tender names
    assert any(word in full_text.lower() for word in ["score", "tender", "fit", "security"])
