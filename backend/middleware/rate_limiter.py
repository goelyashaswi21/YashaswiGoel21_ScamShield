"""
ScamShield Rate Limiting Middleware.

Sliding-window in-memory rate limiter keyed by client IP.
Prevents abuse of WhatsApp webhook, voice, and analysis endpoints.

Production: Replace with Redis-backed distributed rate limiter (e.g., redis-py + lua scripts).
"""

import time
from collections import defaultdict
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """
    Per-IP sliding window rate limiter.
    
    Config:
      - General endpoints: 60 requests/minute
      - Analysis endpoints (/analyze, /whatsapp, /voice): 20 requests/minute
      - Report generation: 10 requests/minute
    """

    LIMITS = {
        "analysis": {"max_requests": 20, "window_seconds": 60},
        "reports": {"max_requests": 10, "window_seconds": 60},
        "general": {"max_requests": 60, "window_seconds": 60},
    }

    ANALYSIS_PREFIXES = ["/analyze", "/whatsapp", "/voice", "/analyze-currency"]
    REPORT_SUFFIXES = ["/report"]

    def __init__(self, app):
        super().__init__(app)
        self._requests: dict[str, list[float]] = defaultdict(list)

    def _classify_endpoint(self, path: str) -> str:
        if any(path.startswith(p) for p in self.ANALYSIS_PREFIXES):
            return "analysis"
        if any(path.endswith(s) for s in self.REPORT_SUFFIXES):
            return "reports"
        return "general"

    def _is_rate_limited(self, client_ip: str, endpoint_class: str) -> bool:
        now = time.time()
        config = self.LIMITS[endpoint_class]
        window = config["window_seconds"]
        max_req = config["max_requests"]

        key = f"{client_ip}:{endpoint_class}"
        # Prune old entries
        self._requests[key] = [t for t in self._requests[key] if now - t < window]
        
        if len(self._requests[key]) >= max_req:
            return True
        
        self._requests[key].append(now)
        return False

    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        endpoint_class = self._classify_endpoint(request.url.path)

        if self._is_rate_limited(client_ip, endpoint_class):
            return JSONResponse(
                status_code=429,
                content={
                    "error": "Rate limit exceeded",
                    "detail": f"Too many requests. Limit: {self.LIMITS[endpoint_class]['max_requests']}/{self.LIMITS[endpoint_class]['window_seconds']}s",
                    "retry_after_seconds": self.LIMITS[endpoint_class]["window_seconds"],
                },
            )

        return await call_next(request)
