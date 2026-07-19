from typing import List
from fastapi import APIRouter
from pydantic import BaseModel
from backend.intelligence.correlation import get_all_cases

router = APIRouter(prefix="/intelligence/hotspots", tags=["Hotspots Intelligence"])

class HotspotPoint(BaseModel):
    case_id: str
    threat_type: str
    threat_subtype: str
    risk_level: str
    risk_score: int
    latitude: float
    longitude: float
    city: str
    timestamp: str
    is_real_pilot: bool

class HotspotsResponse(BaseModel):
    hotspots: List[HotspotPoint]
    total_geolocated: int

@router.get("", response_model=HotspotsResponse)
def get_hotspot_data():
    """
    Returns geographical data for mapped plotting. 
    Gracefully drops any case missing geolocation.
    """
    cases = get_all_cases()
    valid_points = []
    
    for case in cases:
        if case.geolocation:
            is_pilot = case.source_module in ["whatsapp_citizen", "voice_hotline", "counterfeit_currency_cv"]
            valid_points.append(
                HotspotPoint(
                    case_id=case.case_id,
                    threat_type=case.threat_type,
                    threat_subtype=case.threat_subtype,
                    risk_level=case.risk_level.value,
                    risk_score=case.risk_score,
                    latitude=case.geolocation.latitude,
                    longitude=case.geolocation.longitude,
                    city=case.geolocation.city,
                    timestamp=case.timestamp,
                    is_real_pilot=is_pilot
                )
            )

    return HotspotsResponse(
        hotspots=valid_points,
        total_geolocated=len(valid_points)
    )
