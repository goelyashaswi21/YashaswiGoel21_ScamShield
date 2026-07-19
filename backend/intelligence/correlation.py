"""
ScamShield Correlation Engine — Links Cases into Campaigns.

Now powered by a persistent SQLAlchemy relational schema.
"""
from __future__ import annotations

from datetime import datetime, timezone
import re

from backend.models.db import (
    SessionLocal, DBCase, DBCampaign, DBLinkedIdentifier, DBGeoLocation,
    DBRedFlagEvidence, DBChainOfCustodyEntry
)
from backend.models.case import (
    Case, Campaign, LinkedIdentifier, GeoLocation, RedFlagEvidence,
    ChainOfCustodyEntry, CustodyAction, RiskLevel, ReviewStatus
)

# ─── Data Access & Serialization ─────────────────────────────────────────────

def _db_to_pydantic_case(db_case: DBCase) -> Case:
    """Converts the DB Model back to API Pydantic model"""
    linked_ids = [LinkedIdentifier(type=lid.type, value=lid.value) for lid in db_case.identifiers]
    geo = None
    if db_case.geolocation:
        geo = GeoLocation(
            latitude=db_case.geolocation.latitude,
            longitude=db_case.geolocation.longitude,
            city=db_case.geolocation.city,
            state=db_case.geolocation.state,
            country=db_case.geolocation.country
        )
    
    red_flags = [RedFlagEvidence(
        flag=rf.flag, excerpt=rf.excerpt, severity=RiskLevel(rf.severity), reasoning=rf.reasoning
    ) for rf in db_case.red_flags]
    
    coc = [ChainOfCustodyEntry(
        timestamp=c.timestamp, action=CustodyAction(c.action), module=c.module, detail=c.detail
    ) for c in db_case.chain_of_custody]
    
    return Case(
        case_id=db_case.case_id,
        timestamp=db_case.timestamp,
        source_module=db_case.source_module,
        raw_input_reference=db_case.raw_input_reference,
        risk_score=db_case.risk_score,
        risk_level=RiskLevel(db_case.risk_level),
        threat_type=db_case.threat_type,
        threat_subtype=db_case.threat_subtype,
        confidence=db_case.confidence,
        linked_identifiers=linked_ids,
        geolocation=geo,
        red_flags=red_flags,
        recommended_action=db_case.recommended_action,
        chain_of_custody=coc,
        campaign_id=db_case.campaign_id,
        review_status=ReviewStatus(db_case.review_status) if db_case.review_status else ReviewStatus.PENDING,
        reviewer_notes=db_case.reviewer_notes or ""
    )

def _db_to_pydantic_campaign(db_camp: DBCampaign) -> Campaign:
    # Build shared identifiers list dynamically
    all_identifiers = {} # (type, value) -> LinkedIdentifier
    for c in db_camp.cases:
        for lid in c.identifiers:
            key = (lid.type, lid.value)
            if key in all_identifiers:
                all_identifiers[key] = LinkedIdentifier(type=lid.type, value=lid.value)
            else:
                all_identifiers[key] = False # Mark seen once
    
    shared = [v for k, v in all_identifiers.items() if v]

    return Campaign(
        campaign_id=db_camp.campaign_id,
        created_at=db_camp.created_at,
        updated_at=db_camp.updated_at,
        title=db_camp.title,
        description=db_camp.description,
        case_ids=[c.case_id for c in db_camp.cases],
        shared_identifiers=shared,
        peak_risk_score=db_camp.peak_risk_score,
        peak_risk_level=RiskLevel(db_camp.peak_risk_level),
        threat_types=db_camp.threat_types,
        total_cases=db_camp.total_cases,
        geographic_spread=db_camp.geographic_spread
    )


def get_all_cases() -> list[Case]:
    with SessionLocal() as db:
        return [_db_to_pydantic_case(c) for c in db.query(DBCase).all()]

def get_case(case_id: str) -> Case | None:
    with SessionLocal() as db:
        c = db.query(DBCase).filter(DBCase.case_id == case_id).first()
        return _db_to_pydantic_case(c) if c else None

def get_all_campaigns() -> list[Campaign]:
    with SessionLocal() as db:
        return [_db_to_pydantic_campaign(c) for c in db.query(DBCampaign).all()]

def get_campaign(campaign_id: str) -> Campaign | None:
    with SessionLocal() as db:
        c = db.query(DBCampaign).filter(DBCampaign.campaign_id == campaign_id).first()
        return _db_to_pydantic_campaign(c) if c else None

def get_campaign_cases(campaign_id: str) -> list[Case]:
    with SessionLocal() as db:
        c = db.query(DBCampaign).filter(DBCampaign.campaign_id == campaign_id).first()
        if not c:
            return []
        return [_db_to_pydantic_case(case) for case in c.cases]


def clear_store():
    """Reset DB — useful for testing."""
    from backend.models.db import _engine, Base
    Base.metadata.drop_all(bind=_engine)
    Base.metadata.create_all(bind=_engine)


# ─── Normalizer & Fuzzy Hash ────────────────────────────────────────────────

def _normalize_identifier(id_type: str, raw_value: str) -> str:
    """Provides fuzzy matching capability to link messy citizen data."""
    val = raw_value.strip().lower()
    if id_type == "phone":
        # Remove +91, -, spaces, 0 prefix
        val = re.sub(r'[\s\-+]', '', val)
        if val.startswith('91') and len(val) > 10:
            val = val[2:]
        if val.startswith('0'):
            val = val[1:]
    return val

# ─── Intelligence Fusion Ingestion ──────────────────────────────────────────

def ingest_case(case: Case) -> Case:
    """
    Ingests a case into the SQL Database, handles Fuzzy matching correlation,
    computes Severity Gravity, and returns updated pydantic model.
    """
    with SessionLocal() as db:
        # Create Case DB Record
        db_case = DBCase(
            case_id=case.case_id,
            timestamp=case.timestamp,
            source_module=case.source_module,
            raw_input_reference=case.raw_input_reference,
            risk_score=case.risk_score,
            risk_level=case.risk_level.value,
            threat_type=case.threat_type,
            threat_subtype=case.threat_subtype,
            confidence=case.confidence,
            recommended_action=case.recommended_action
        )
        
        # Add Geo Location
        if case.geolocation:
            db_case.geolocation = DBGeoLocation(
                latitude=case.geolocation.latitude,
                longitude=case.geolocation.longitude,
                city=case.geolocation.city,
                state=case.geolocation.state,
                country=case.geolocation.country
            )
            
        # Add Evidence
        for rf in case.red_flags:
            db_case.red_flags.append(DBRedFlagEvidence(
                flag=rf.flag, excerpt=rf.excerpt, severity=rf.severity.value, reasoning=rf.reasoning
            ))
            
        # Add Custody entry for ingestion
        db_case.chain_of_custody.append(DBChainOfCustodyEntry(
            timestamp=datetime.now(timezone.utc).isoformat(),
            action=CustodyAction.INGESTED.value,
            module="intelligence_fusion_layer",
            detail=f"Case persisted from {case.source_module}"
        ))
        
        # Find Matches using Fuzzy Identities
        matches = []
        for lid in case.linked_identifiers:
            norm_val = _normalize_identifier(lid.type, lid.value)
            db_case.identifiers.append(DBLinkedIdentifier(
                type=lid.type, value=lid.value, normalized_value=norm_val
            ))
            
            # Query for existing normalized cases (excluding this self case)
            db_matches = db.query(DBCase).join(DBLinkedIdentifier).filter(
                DBLinkedIdentifier.normalized_value == norm_val
            ).all()
            
            for m in db_matches:
                if m.case_id != case.case_id and m not in matches:
                    matches.append(m)
        
        # Determine Campaign Linkage
        if matches:
            # Create Audit
            db_case.chain_of_custody.append(DBChainOfCustodyEntry(
                timestamp=datetime.now(timezone.utc).isoformat(),
                action=CustodyAction.CORRELATED.value,
                module="correlation_engine",
                detail=f"Fuzzy-matched {len(matches)} cases"
            ))
            
            existing_camp = next((m.campaign for m in matches if m.campaign_id), None)
            
            if existing_camp:
                # Add to existing Campaign
                db_case.campaign = existing_camp
                existing_camp.updated_at = datetime.now(timezone.utc).isoformat()
                
                if db_case.risk_score > existing_camp.peak_risk_score:
                    existing_camp.peak_risk_score = db_case.risk_score
                    existing_camp.peak_risk_level = db_case.risk_level
                    
                cur_threats = existing_camp.threat_types
                if db_case.threat_type not in cur_threats:
                    cur_threats.append(db_case.threat_type)
                    existing_camp.threat_types = cur_threats
                    
                if db_case.geolocation and db_case.geolocation.city:
                    cur_geos = existing_camp.geographic_spread
                    if db_case.geolocation.city not in cur_geos:
                        cur_geos.append(db_case.geolocation.city)
                        existing_camp.geographic_spread = cur_geos
            else:
                # Create New Campaign
                all_linked = [db_case] + matches
                cities = list(set([c.geolocation.city for c in all_linked if c.geolocation and c.geolocation.city]))
                
                new_camp = DBCampaign(
                    campaign_id=f"CAMP-{case.case_id[:6]}",
                    created_at=datetime.now(timezone.utc).isoformat(),
                    updated_at=datetime.now(timezone.utc).isoformat(),
                    title=f"{case.threat_type.replace('_', ' ').title()} Ring",
                    description=f"Automated ring detection",
                    peak_risk_score=max(c.risk_score for c in all_linked),
                    peak_risk_level=max((c.risk_level for c in all_linked), key=lambda r: ["low", "medium", "high", "critical"].index(r)),
                )
                new_camp.threat_types = list({c.threat_type for c in all_linked})
                new_camp.geographic_spread = cities
                
                db.add(new_camp)
                for c in all_linked:
                    c.campaign = new_camp
                    # We can't safely append to chain of custody of old items natively 
                    # without touching all models, but we'll add to the new one:
                
            db_case.chain_of_custody.append(DBChainOfCustodyEntry(
                timestamp=datetime.now(timezone.utc).isoformat(),
                action=CustodyAction.CAMPAIGN_LINKED.value,
                module="correlation_engine",
                detail="Linked to AI cluster."
            ))
            
            # --- Campaign Severity Multiplier Rule ---
            # Increase severity score by counting geo spread + case density
            if db_case.campaign:
                camp = db_case.campaign
                avg_risk = sum([c.risk_score for c in camp.cases]) / float(len(camp.cases))
                camp.severity_score = avg_risk * (len(camp.cases) * 1.5) * (len(camp.geographic_spread) * 1.2)
                
        db.add(db_case)
        db.commit()
        db.refresh(db_case)
        
        return _db_to_pydantic_case(db_case)
