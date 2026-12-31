"""Code that runs around every request."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.request_logging import RequestLoggingMiddleware


def register_middleware(app: FastAPI) -> None:
    # The middleware added last runs first: rate limiting, then request logging, then CORS.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestLoggingMiddleware)
    if settings.RATE_LIMIT_ENABLED:
        app.add_middleware(
            RateLimitMiddleware,
            requests_per_window=settings.RATE_LIMIT_DEFAULT_REQUESTS,
            window_seconds=settings.RATE_LIMIT_DEFAULT_WINDOW,
        )
