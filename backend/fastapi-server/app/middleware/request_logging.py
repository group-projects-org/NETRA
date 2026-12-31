"""
Request Logging Middleware for NETRA FastAPI backend.
Logs incoming requests, client IP, processing time, and response status code.
Injects 'X-Process-Time' header into HTTP responses.
"""

import time
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.core.logging import logger


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware that records metrics and logs each HTTP request and response cycle.
    """

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        start_time = time.perf_counter()
        client_ip = request.client.host if request.client else "unknown"
        method = request.method
        path = request.url.path

        try:
            response = await call_next(request)
            process_time_ms = (time.perf_counter() - start_time) * 1000
            response.headers["X-Process-Time"] = f"{process_time_ms:.2f}ms"

            # Skip logging health check polling spam unless it fails
            if path in ("/health", "/health/"):
                return response

            status_code = response.status_code
            log_msg = f"{method} {path} - {status_code} ({process_time_ms:.2f}ms) [Client: {client_ip}]"

            if status_code >= 500:
                logger.error(log_msg)
            elif status_code >= 400:
                logger.warning(log_msg)
            else:
                logger.info(log_msg)

            return response
        except Exception as exc:
            process_time_ms = (time.perf_counter() - start_time) * 1000
            logger.exception(
                f"{method} {path} - Unhandled Exception ({process_time_ms:.2f}ms) [Client: {client_ip}]: {exc}"
            )
            raise exc
