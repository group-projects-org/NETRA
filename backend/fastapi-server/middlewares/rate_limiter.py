"""
Rate Limiting Middleware and utilities for NETRA FastAPI backend.
Provides both global middleware and per-route rate limiting with
support for In-Memory sliding-window and Redis-backed distributed storage.
"""

import asyncio
import functools
import inspect
import threading
import time
from abc import ABC, abstractmethod
from typing import Callable, Dict, List, Optional, Set, Tuple

from fastapi import HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

from config.logging import logger
from settings import settings


class BaseRateLimiter(ABC):
    """Abstract rate limiter backend interface."""

    @abstractmethod
    async def is_allowed(
        self, key: str, max_requests: int, window_seconds: int
    ) -> Tuple[bool, int, int, int]:
        """
        Check if request for given key is allowed under rate limits.

        Returns:
            Tuple of:
            - allowed (bool): True if allowed, False if exceeded
            - remaining (int): Number of remaining allowed requests
            - reset_time (int): Seconds until current window resets
            - retry_after (int): Seconds client must wait before retrying (0 if allowed)
        """
        pass


class InMemoryRateLimiter(BaseRateLimiter):
    """
    Sliding-window in-memory rate limiter using request timestamps.
    Includes thread-safe locking and automatic memory cleanup.
    """

    def __init__(self, cleanup_interval_seconds: int = 300) -> None:
        self._storage: Dict[str, List[float]] = {}
        self._lock = threading.Lock()
        self._last_cleanup = time.time()
        self._cleanup_interval = cleanup_interval_seconds

    def _cleanup_stale(self, now: float) -> None:
        """Evict expired keys to prevent memory leaks."""
        if now - self._last_cleanup < self._cleanup_interval:
            return
        self._last_cleanup = now
        stale_keys = [
            k for k, timestamps in self._storage.items()
            if not timestamps or (now - timestamps[-1] > 3600)
        ]
        for k in stale_keys:
            self._storage.pop(k, None)

    def is_allowed_sync(
        self, key: str, max_requests: int, window_seconds: int
    ) -> Tuple[bool, int, int, int]:
        with self._lock:
            now = time.time()
            self._cleanup_stale(now)

            cutoff = now - window_seconds
            timestamps = self._storage.setdefault(key, [])
            # Prune timestamps older than window
            timestamps[:] = [t for t in timestamps if t > cutoff]

            count = len(timestamps)
            if count >= max_requests:
                # Window limit exceeded
                oldest = timestamps[0]
                retry_after = max(1, int(oldest + window_seconds - now))
                reset_time = retry_after
                return False, 0, reset_time, retry_after

            # Record this request
            timestamps.append(now)
            remaining = max_requests - len(timestamps)
            reset_time = int(window_seconds - (now - timestamps[0])) if timestamps else window_seconds
            return True, max(0, remaining), max(1, reset_time), 0

    async def is_allowed(
        self, key: str, max_requests: int, window_seconds: int
    ) -> Tuple[bool, int, int, int]:
        return self.is_allowed_sync(key, max_requests, window_seconds)


class RedisRateLimiter(BaseRateLimiter):
    """
    Distributed sliding-window rate limiter powered by Redis sorted sets.
    Gracefully falls back to InMemoryRateLimiter if Redis is unreachable.
    """

    def __init__(self, redis_url: str) -> None:
        self.redis_url = redis_url
        self._redis = None
        self._fallback = InMemoryRateLimiter()
        self._redis_available = True

    async def _get_client(self):
        if self._redis is None:
            try:
                import redis.asyncio as aioredis
                self._redis = aioredis.from_url(
                    self.redis_url,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=2.0,
                    socket_timeout=2.0,
                )
                await self._redis.ping()
                self._redis_available = True
            except Exception as e:
                self._redis_available = False
                logger.warning(
                    f"Redis unavailable for rate limiter at {self.redis_url}: {e}. "
                    "Gracefully falling back to in-memory rate limiting."
                )
        return self._redis

    async def is_allowed(
        self, key: str, max_requests: int, window_seconds: int
    ) -> Tuple[bool, int, int, int]:
        client = await self._get_client()
        if not client or not self._redis_available:
            return await self._fallback.is_allowed(key, max_requests, window_seconds)

        now = time.time()
        redis_key = f"rate_limit:{key}"
        window_start = now - window_seconds

        try:
            pipe = client.pipeline()
            # Remove timestamps outside current window
            pipe.zremrangebyscore(redis_key, 0, window_start)
            # Count remaining items in window
            pipe.zcard(redis_key)
            # Add current timestamp
            pipe.zadd(redis_key, {str(now): now})
            # Set key expiry slightly longer than window
            pipe.expire(redis_key, int(window_seconds + 5))
            results = await pipe.execute()

            current_count = results[1]
            if current_count >= max_requests:
                # Remove the timestamp we just tentatively added
                await client.zrem(redis_key, str(now))
                # Fetch oldest timestamp to compute exact retry after
                oldest = await client.zrange(redis_key, 0, 0, withscores=True)
                retry_after = (
                    max(1, int(float(oldest[0][1]) + window_seconds - now))
                    if oldest else window_seconds
                )
                return False, 0, retry_after, retry_after

            remaining = max(0, max_requests - (current_count + 1))
            return True, remaining, window_seconds, 0
        except Exception as e:
            logger.warning(f"Error querying Redis rate limiter ({e}); falling back to memory.")
            self._redis_available = False
            return await self._fallback.is_allowed(key, max_requests, window_seconds)


# Factory function to get active backend
def create_rate_limiter() -> BaseRateLimiter:
    storage = getattr(settings, "RATE_LIMIT_STORAGE", "memory").lower()
    if storage == "redis":
        return RedisRateLimiter(settings.redis_connection_url)
    return InMemoryRateLimiter()


# Default singleton instance
rate_limiter_instance: BaseRateLimiter = create_rate_limiter()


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
