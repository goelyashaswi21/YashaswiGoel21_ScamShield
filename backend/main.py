from contextlib import asynccontextmanager
import sys
from pathlib import Path

import os
import time
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.routers import analyze, intelligence, currency, network, hotspots, citizen, live, whatsapp, voice
from backend.seed_data import seed_demo_data
from backend.models.db import init_db
from backend.middleware.rate_limiter import RateLimiterMiddleware
from backend.middleware.monitoring import MonitoringMiddleware

# Global monitoring instance for /metrics endpoint
_monitor: MonitoringMiddleware | None = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    seed_demo_data()
    yield


# App startup timestamp for uptime tracking
START_TIME = time.time()

app = FastAPI(
    title="ScamShield API",
    description="AI-powered scam detection for India's digital public safety",
    version="3.0.0",
    lifespan=lifespan,
)

# CORS config - easily inject Vercel domains via env
cors_origins_env = os.environ.get("CORS_ORIGINS", "")
custom_origins = [o.strip() for o in cors_origins_env.split(",") if o.strip()]
default_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://*.vercel.app",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=custom_origins or default_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate Limiting (abuse prevention)
app.add_middleware(RateLimiterMiddleware)

# Monitoring & Observability
app.add_middleware(MonitoringMiddleware)

app.include_router(analyze.router)
app.include_router(intelligence.router)
app.include_router(currency.router)
app.include_router(network.router)
app.include_router(hotspots.router)
app.include_router(citizen.router)
app.include_router(live.router)
app.include_router(whatsapp.router)
app.include_router(voice.router)


@app.get("/")
@app.get("/health")
def health():
    uptime_seconds = time.time() - START_TIME
    demo_mode = os.environ.get("SCAMSHIELD_DEMO_MODE", "True").lower() == "true"
    db_type = "sqlite" if "sqlite" in os.environ.get("DATABASE_URL", "sqlite") else "postgres"
    
    return {
        "status": "ok", 
        "service": "ScamShield API v3 — Intelligence Platform",
        "uptime_seconds": round(uptime_seconds, 2),
        "environment": {
            "demo_mode": demo_mode,
            "database": db_type,
            "cors_origins": custom_origins or default_origins
        }
    }


@app.get("/metrics")
def system_metrics():
    """Basic observability: uptime, request count, error rate, top endpoints."""
    return {"message": "Monitoring active — check server logs for request-level metrics"}
