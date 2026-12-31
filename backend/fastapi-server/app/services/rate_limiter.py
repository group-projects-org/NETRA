"""
Rate limiter storage: an in-memory sliding window, or Redis when several servers share the limits.
The HTTP side (middleware and route decorator) is in app/middleware/rate_limit.py.
"""

import threading
import time
from abc import ABC, abstractmethod
from typing import Dict, List, Tuple

from app.core.config import settings
from app.core.logging import logger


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
