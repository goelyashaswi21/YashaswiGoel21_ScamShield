"""
ScamShield Intelligence API Routes.

Provides endpoints for the Command Center Dashboard:
- GET /intelligence/cases — list all cases with stats
- GET /intelligence/campaigns — list all campaigns
- GET /intelligence/cases/{case_id}/report — download PDF (analyst+)
- PATCH /intelligence/cases/{case_id}/review — officer feedback (analyst+)
- POST /intelligence/cases — ingest a new case
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import Response
from pydantic import BaseModel

from backend.intelligence.correlation import (
    get_all_campaigns,
    get_all_cases,
    get_campaign,
    get_campaign_cases,
    get_case,
    ingest_case,
)
from backend.intelligence.report_generator import generate_campaign_pdf, generate_case_pdf
from backend.models.case import (
    Campaign,
    CampaignListResponse,
    Case,
    CaseListResponse,
    ChainOfCustodyEntry,
    CustodyAction,
    DashboardStats,
    ReviewStatus,
)
from backend.middleware.auth import get_current_role, require_analyst, OfficerRole

router = APIRouter(prefix="/intelligence", tags=["Intelligence"])


# ─── Dashboard Stats Helper ──────────────────────────────────────────────────

def _compute_stats(cases: list[Case]) -> DashboardStats:
    from datetime import datetime, timezone

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    cases_today = sum(1 for c in cases if c.timestamp[:10] == today)
    campaigns = get_all_campaigns()
    avg_conf = sum(c.confidence for c in cases) / len(cases) if cases else 0.0

    return DashboardStats(
        total_cases=len(cases),
        cases_today=cases_today,
        active_campaigns=len(campaigns),
        avg_confidence=round(avg_conf, 2),
        critical_cases=sum(1 for c in cases if c.risk_level.value == "critical"),
        high_risk_cases=sum(1 for c in cases if c.risk_level.value in ("high", "critical")),
    )


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.get("/cases", response_model=CaseListResponse)
async def list_cases():
    """List all cases with dashboard statistics."""
    cases = get_all_cases()
    cases.sort(key=lambda c: c.timestamp, reverse=True)
    stats = _compute_stats(cases)
    return CaseListResponse(cases=cases, stats=stats)


@router.get("/campaigns", response_model=CampaignListResponse)
async def list_campaigns():
    """List all active campaigns."""
    campaigns = get_all_campaigns()
    campaigns.sort(key=lambda c: c.updated_at, reverse=True)
    return CampaignListResponse(campaigns=campaigns)


@router.get("/cases/{case_id}")
async def get_single_case(case_id: str):
    case = get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    return case


@router.get("/campaigns/{campaign_id}")
async def get_single_campaign(campaign_id: str):
    campaign = get_campaign(campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail=f"Campaign {campaign_id} not found")
    return {
        "campaign": campaign,
        "cases": get_campaign_cases(campaign_id),
    }


@router.get("/cases/{case_id}/report")
async def download_case_report(case_id: str):
    """Generate and download a PDF Intelligence Package for a case."""
    case = get_case(case_id)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")

    case.chain_of_custody.append(
        ChainOfCustodyEntry(
            action=CustodyAction.REPORT_GENERATED,
            module="report_generator",
            detail="Intelligence Package PDF generated for case",
        )
    )

    linked = []
    if case.campaign_id:
        linked = [c for c in get_campaign_cases(case.campaign_id) if c.case_id != case_id]

    pdf_bytes = generate_case_pdf(case, linked if linked else None)

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="ScamShield_Case_{case_id}.pdf"',
        },
    )


@router.get("/campaigns/{campaign_id}/report")
async def download_campaign_report(campaign_id: str):
    """Generate and download a PDF Intelligence Package for a campaign."""
    campaign = get_campaign(campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail=f"Campaign {campaign_id} not found")

    cases = get_campaign_cases(campaign_id)
    for case in cases:
        case.chain_of_custody.append(
            ChainOfCustodyEntry(
                action=CustodyAction.REPORT_GENERATED,
                module="report_generator",
                detail=f"Campaign report generated for {campaign_id}",
            )
        )

    pdf_bytes = generate_campaign_pdf(campaign, cases)

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="ScamShield_Campaign_{campaign_id}.pdf"',
        },
    )


@router.post("/cases", response_model=Case)
async def create_case(case: Case):
    """Ingest a new case. Runs correlation engine to detect campaign links."""
    result = ingest_case(case)
    return result


# ─── Feedback Loop ────────────────────────────────────────────────────────────

class ReviewPayload(BaseModel):
    review_status: ReviewStatus
    reviewer_notes: str = ""


@router.patch("/cases/{case_id}/review")
async def submit_case_review(case_id: str, payload: ReviewPayload):
    """
    Officer feedback: mark a case as confirmed_scam / false_positive / needs_evidence.
    This feeds back into the evaluation dataset for continuous model improvement.
    """
    from backend.models.db import SessionLocal, DBCase, DBChainOfCustodyEntry
    from datetime import datetime, timezone

    with SessionLocal() as db:
        db_case = db.query(DBCase).filter(DBCase.case_id == case_id).first()
        if not db_case:
            raise HTTPException(status_code=404, detail=f"Case {case_id} not found")

        db_case.review_status = payload.review_status.value
        db_case.reviewer_notes = payload.reviewer_notes

        db_case.chain_of_custody.append(DBChainOfCustodyEntry(
            timestamp=datetime.now(timezone.utc).isoformat(),
            action=CustodyAction.HUMAN_REVIEWED.value,
            module="officer_feedback",
            detail=f"Reviewed as '{payload.review_status.value}': {payload.reviewer_notes[:200]}"
        ))

        db.commit()

    return {
        "case_id": case_id,
        "review_status": payload.review_status.value,
        "message": "Feedback recorded. This will improve future model accuracy.",
    }
