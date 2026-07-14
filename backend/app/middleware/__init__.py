"""
Middleware package — request logging.
"""
import time
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Logs method, path, status, and response time for every request."""

    async def dispatch(self, request: Request, call_next) -> Response:
        start = time.perf_counter()
        response = await call_next(request)
        elapsed = (time.perf_counter() - start) * 1000  # ms

        # Skip noisy paths
        path = request.url.path
        if path in ("/health", "/favicon.ico"):
            return response

        print(
            f"[API] {request.method:7s} {path:40s} -> {response.status_code} ({elapsed:.0f}ms)"
        )
        return response
