"""
Rate limiting for HTTP requests: a global middleware and a decorator for single routes.
The counting itself is in app/services/rate_limiter.py.
"""

import asyncio
import functools
import inspect
from typing import Callable, Optional, Set

from fastapi import HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

from app.core.config import settings
from app.core.logging import logger
from app.services.rate_limiter import BaseRateLimiter, rate_limiter_instance


def get_client_ip(request: Request) -> str:
    """Extract real client IP address considering proxy headers."""
    # Check common reverse proxy headers
    for header in ("cf-connecting-ip", "x-real-ip", "x-forwarded-for"):
        val = request.headers.get(header)
        if val:
            # If multiple IPs in X-Forwarded-For, first is original client
            ip = val.split(",")[0].strip()
            if ip:
                return ip
    if request.client and request.client.host:
        return request.client.host
    return "127.0.0.1"


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    FastAPI / Starlette Middleware enforcing global rate limits.
    Injects standard rate limit headers into all responses:
    - X-RateLimit-Limit
    - X-RateLimit-Remaining
    - X-RateLimit-Reset
    - Retry-After (on HTTP 429)
    """

    DEFAULT_EXEMPT_PATHS: Set[str] = {
        "/",
        "/health",
        "/health/db",
        "/health/examiners",
        "/api/captcha_otp/recaptcha",
        "/captcha_otp/recaptcha",
        "/docs",
        "/redoc",
        "/openapi.json",
        "/favicon.ico",
    }

    def __init__(
        self,
        app,
        requests_per_window: Optional[int] = None,
        window_seconds: Optional[int] = None,
        exempt_paths: Optional[Set[str]] = None,
        limiter: Optional[BaseRateLimiter] = None,
        key_func: Optional[Callable[[Request], str]] = None,
    ) -> None:
        super().__init__(app)
        self.requests_per_window = (
            requests_per_window or getattr(settings, "RATE_LIMIT_DEFAULT_REQUESTS", 60)
        )
        self.window_seconds = (
            window_seconds or getattr(settings, "RATE_LIMIT_DEFAULT_WINDOW", 60)
        )
        self.exempt_paths = exempt_paths or self.DEFAULT_EXEMPT_PATHS
        self.limiter = limiter or rate_limiter_instance
        self.key_func = key_func or get_client_ip

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        # Check if rate limiting is globally disabled
        if not getattr(settings, "RATE_LIMIT_ENABLED", True):
            return await call_next(request)

        # Skip exempt paths
        if request.url.path in self.exempt_paths:
            return await call_next(request)

        # Extract client identifier
        client_key = self.key_func(request)
        allowed, remaining, reset_time, retry_after = await self.limiter.is_allowed(
            key=client_key,
            max_requests=self.requests_per_window,
            window_seconds=self.window_seconds,
        )

        if not allowed:
            logger.warning(
                f"Rate limit exceeded for client {client_key} on {request.method} {request.url.path}. "
                f"Retry after: {retry_after}s"
            )
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "success": False,
                    "message": "Too many requests. Please slow down and try again later.",
                    "retry_after": retry_after,
                },
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(self.requests_per_window),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(reset_time),
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(self.requests_per_window)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-RateLimit-Reset"] = str(reset_time)
        return response


def rate_limit(requests: int = 10, window: int = 60, key_func: Optional[Callable[[Request], str]] = None):
    """
    Endpoint decorator or FastAPI dependency for route-specific rate limiting.

    Usage:
        @router.post("/send-email-otp", dependencies=[Depends(rate_limit(requests=5, window=60))])
        async def send_otp(): ...

        or directly as a decorator:
        @router.post("/send-email-otp")
        @rate_limit(requests=5, window=60)
        async def send_otp(request: Request): ...
    """
    key_extractor = key_func or get_client_ip

    def decorator(func: Callable):
        if inspect.iscoroutinefunction(func):
            @functools.wraps(func)
            async def async_wrapper(*args, **kwargs):
                # Find request in args or kwargs
                request: Optional[Request] = kwargs.get("request")
                if not request:
                    for arg in args:
                        if isinstance(arg, Request):
                            request = arg
                            break
                if request:
                    path = request.scope.get("path", "") if hasattr(request, "scope") else ""
                    client_key = f"{key_extractor(request)}:{path}"
                    allowed, remaining, reset_time, retry_after = await rate_limiter_instance.is_allowed(
                        key=client_key, max_requests=requests, window_seconds=window
                    )
                    if not allowed:
                        raise HTTPException(
                            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                            detail={
                                "success": False,
                                "message": f"Rate limit of {requests} requests per {window}s exceeded for this endpoint.",
                                "retry_after": retry_after,
                            },
                            headers={"Retry-After": str(retry_after)},
                        )
                return await func(*args, **kwargs)
            return async_wrapper
        else:
            @functools.wraps(func)
            def sync_wrapper(*args, **kwargs):
                request: Optional[Request] = kwargs.get("request")
                if not request:
                    for arg in args:
                        if isinstance(arg, Request):
                            request = arg
                            break
                if request:
                    path = request.scope.get("path", "") if hasattr(request, "scope") else ""
                    client_key = f"{key_extractor(request)}:{path}"
                    if hasattr(rate_limiter_instance, "is_allowed_sync"):
                        allowed, remaining, reset_time, retry_after = rate_limiter_instance.is_allowed_sync(
                            key=client_key, max_requests=requests, window_seconds=window
                        )
                    else:
                        loop = asyncio.new_event_loop()
                        try:
                            allowed, remaining, reset_time, retry_after = loop.run_until_complete(
                                rate_limiter_instance.is_allowed(
                                    key=client_key, max_requests=requests, window_seconds=window
                                )
                            )
                        finally:
                            loop.close()
                    if not allowed:
                        raise HTTPException(
                            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                            detail={
                                "success": False,
                                "message": f"Rate limit of {requests} requests per {window}s exceeded.",
                                "retry_after": retry_after,
                            },
                            headers={"Retry-After": str(retry_after)},
                        )
                return func(*args, **kwargs)
            return sync_wrapper

    # Also supports FastAPI Depends: rate_limit(requests=5, window=60) returns an async callable
    async def dependency(request: Request):
        path = request.scope.get("path", "") if hasattr(request, "scope") else ""
        client_key = f"{key_extractor(request)}:{path}"
        allowed, remaining, reset_time, retry_after = await rate_limiter_instance.is_allowed(
            key=client_key, max_requests=requests, window_seconds=window
        )
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "success": False,
                    "message": f"Rate limit of {requests} requests per {window}s exceeded.",
                    "retry_after": retry_after,
                },
                headers={"Retry-After": str(retry_after)},
            )

    decorator.__call__ = dependency
    return decorator
