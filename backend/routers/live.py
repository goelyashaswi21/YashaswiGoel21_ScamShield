import os
import time
from fastapi import APIRouter
from pydantic import BaseModel

from backend.routers.analyze import classify_transcript_llm
from backend.intelligence.correlation import ingest_case
from backend.models.case import (
    Case,
    LinkedIdentifier,
    GeoLocation,
    RedFlagEvidence,
    ChainOfCustodyEntry,
    CustodyAction,
    RiskLevel
)

router = APIRouter(prefix="/live-protection", tags=["Live Protection"])

class LiveCallRequest(BaseModel):
    transcript: str
    session_id: str

class LiveCallResponse(BaseModel):
    risk_level: str
    risk_score: int
    threat_subtype: str
    escalated: bool
    flags: list[str]

@router.post("/analyze", response_model=LiveCallResponse)
async def analyze_live_call(body: LiveCallRequest):
    # This endpoint is called every ~10s with the *cumulative* transcript.
    # It classifies the text. If risk >= HIGH, it triggers the escalation ingestion.
    if not body.transcript.strip():
         return LiveCallResponse(risk_level="low", risk_score=0, threat_subtype="None", escalated=False, flags=[])

    analysis_res = await classify_transcript_llm(body.transcript, language="en")
    
    escalated = False
    case_risk_eval = RiskLevel.LOW
    
    if analysis_res.risk_level in ["critical", "high"]:
        escalated = True
        case_risk_eval = RiskLevel.CRITICAL if analysis_res.risk_level == "critical" else RiskLevel.HIGH
        
        # Ingest the case instantly to the dashboard
        red_flags = [RedFlagEvidence(
            flag=rf.flag, excerpt=rf.excerpt, severity=case_risk_eval, reasoning="Live Call Guardian Intercept"
        ) for rf in analysis_res.red_flags]
        
        new_case = Case(
            source_module="live_call_protection",
            raw_input_reference=f"live_session_{body.session_id}",
            risk_score=analysis_res.risk_score,
            risk_level=case_risk_eval,
            threat_type=analysis_res.scam_type,
            threat_subtype=analysis_res.scam_subtype,
            confidence=analysis_res.confidence,
            linked_identifiers=[LinkedIdentifier(type="device_fingerprint", value=f"live_{body.session_id}")],
            geolocation=GeoLocation(latitude=22.5726, longitude=88.3639, city="Kolkata", state="West Bengal"), # Mock user loc
            red_flags=red_flags,
            recommended_action="IMMEDIATE HANG UP. File complaint to 1930.",
            chain_of_custody=[
                ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="live_call_protection", detail="Live audio transcript ingestion"),
                ChainOfCustodyEntry(action=CustodyAction.CLASSIFIED, module="core_classifier", detail="Escalated via running transcript")
            ]
        )
        ingest_case(new_case)
        

    return LiveCallResponse(
        risk_level=analysis_res.risk_level,
        risk_score=analysis_res.risk_score,
        threat_subtype=analysis_res.scam_subtype,
        escalated=escalated,
        flags=[f.flag for f in analysis_res.red_flags]
    )
