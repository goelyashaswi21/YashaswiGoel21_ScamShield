"""
ScamShield Intelligence Fusion Layer — Unified Case & Campaign Data Models.

Every detection module (scam classifier, counterfeit CV, etc.) writes to the
same Case entity. The correlation engine groups related Cases into Campaigns.
A full chain-of-custody log ensures every automated step is auditable.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# ─── Enums ────────────────────────────────────────────────────────────────────

class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ReviewStatus(str, Enum):
    """Officer review disposition."""
    PENDING = "pending"
    CONFIRMED_SCAM = "confirmed_scam"
    FALSE_POSITIVE = "false_positive"
    NEEDS_EVIDENCE = "needs_evidence"


class CustodyAction(str, Enum):
    """Enumerated processing steps for chain-of-custody audit."""
    INGESTED = "ingested"
    CLASSIFIED = "classified"
    CORRELATED = "correlated"
    CAMPAIGN_LINKED = "campaign_linked"
    REPORT_GENERATED = "report_generated"
    HUMAN_REVIEWED = "human_reviewed"
    ESCALATED = "escalated"


# ─── Sub-models ───────────────────────────────────────────────────────────────

class GeoLocation(BaseModel):
    """Optional geographic context for a case."""
    latitude: float
    longitude: float
    city: Optional[str] = None
    state: Optional[str] = None
    country: str = "IN"


class RedFlagEvidence(BaseModel):
    """A single piece of evidence extracted by the detection module."""
    flag: str
    excerpt: str
    severity: RiskLevel
    reasoning: str = ""  # Explains *why* the AI flagged this — legal defensibility


class ChainOfCustodyEntry(BaseModel):
    """Immutable audit record: who/what touched this case and when."""
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    action: CustodyAction
    module: str  # e.g. "digital_arrest_classifier", "correlation_engine"
    detail: str = ""


class LinkedIdentifier(BaseModel):
    """A phone number, UPI ID, device fingerprint, or any linkable entity."""
    type: str  # "phone", "upi_id", "device_fingerprint", "ip_address", "email"
    value: str


# ─── Core Case Entity ────────────────────────────────────────────────────────

class Case(BaseModel):
    """
    Unified intelligence case created by any detection module.
    Designed for cross-module correlation and legal auditability.
    """
    case_id: str = Field(default_factory=lambda: f"CASE-{uuid.uuid4().hex[:8].upper()}")
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    source_module: str  # e.g. "digital_arrest_classifier", "upi_fraud_detector"
    raw_input_reference: str  # hash or truncated reference to original input
    risk_score: int = Field(ge=0, le=100)
    risk_level: RiskLevel
    threat_type: str  # e.g. "digital_arrest_impersonation", "upi_payment_fraud"
    threat_subtype: str = ""
    confidence: float = Field(ge=0.0, le=1.0)

    linked_identifiers: list[LinkedIdentifier] = []
    geolocation: Optional[GeoLocation] = None

    red_flags: list[RedFlagEvidence] = []
    recommended_action: str = ""

    chain_of_custody: list[ChainOfCustodyEntry] = []

    # Campaign linkage (set by correlation engine)
    campaign_id: Optional[str] = None

    # Officer review feedback loop
    review_status: ReviewStatus = ReviewStatus.PENDING
    reviewer_notes: str = ""


# ─── Campaign Entity ─────────────────────────────────────────────────────────

class Campaign(BaseModel):
    """
    A cluster of related Cases linked by shared identifiers,
    suggesting a coordinated fraud operation.
    """
    campaign_id: str = Field(default_factory=lambda: f"CAMPAIGN-{uuid.uuid4().hex[:6].upper()}")
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    title: str = ""  # Human-readable label, e.g. "Mumbai CBI Impersonation Ring"
    description: str = ""

    case_ids: list[str] = []
    shared_identifiers: list[LinkedIdentifier] = []

    # Aggregated risk — highest across member cases
    peak_risk_score: int = 0
    peak_risk_level: RiskLevel = RiskLevel.LOW
    threat_types: list[str] = []

    total_cases: int = 0
    geographic_spread: list[str] = []  # city names


# ─── API Response wrappers ────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_cases: int
    cases_today: int
    active_campaigns: int
    avg_confidence: float
    critical_cases: int
    high_risk_cases: int


class CaseListResponse(BaseModel):
    cases: list[Case]
    stats: DashboardStats


class CampaignListResponse(BaseModel):
    campaigns: list[Campaign]
