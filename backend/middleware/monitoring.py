"""
ScamShield Monitoring & Observability Middleware.

Logs every request with: endpoint, method, status code, latency, client IP.
Exposes /health and /metrics endpoints for system observability.

Production: Forward structured logs to ELK/Datadog/CloudWatch.
"""

import time
import logging
from collections import defaultdict
from datetime import datetime, timezone

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

logger = logging.getLogger("scamshield.monitor")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)


class MonitoringMiddleware(BaseHTTPMiddleware):
    """Tracks request metrics and logs every API call."""

    def __init__(self, app):
        super().__init__(app)
        self.request_count = 0
        self.error_count = 0
        self.endpoint_stats: dict[str, dict] = defaultdict(
            lambda: {"count": 0, "errors": 0, "total_latency_ms": 0.0}
        )
        self.start_time = datetime.now(timezone.utc)

    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        self.request_count += 1
        path = request.url.path
        method = request.method

        try:
            response = await call_next(request)
            elapsed_ms = (time.perf_counter() - start) * 1000

            self.endpoint_stats[path]["count"] += 1
            self.endpoint_stats[path]["total_latency_ms"] += elapsed_ms

            if response.status_code >= 400:
                self.error_count += 1
                self.endpoint_stats[path]["errors"] += 1

            logger.info(
                f"{method} {path} → {response.status_code} | {elapsed_ms:.1f}ms | "
                f"IP:{request.client.host if request.client else '?'}"
            )
            return response

        except Exception as e:
            self.error_count += 1
            self.endpoint_stats[path]["errors"] += 1
            elapsed_ms = (time.perf_counter() - start) * 1000
            logger.error(f"{method} {path} → ERROR | {elapsed_ms:.1f}ms | {str(e)[:100]}")
            raise

    def get_metrics(self) -> dict:
        uptime = (datetime.now(timezone.utc) - self.start_time).total_seconds()
        error_rate = (self.error_count / self.request_count * 100) if self.request_count > 0 else 0.0
        return {
            "uptime_seconds": round(uptime, 1),
            "total_requests": self.request_count,
            "total_errors": self.error_count,
            "error_rate_percent": round(error_rate, 2),
            "top_endpoints": dict(
                sorted(self.endpoint_stats.items(), key=lambda x: x[1]["count"], reverse=True)[:10]
            ),
        }
