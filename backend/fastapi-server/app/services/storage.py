"""
Short-lived key/value storage in Redis, with an in-memory fallback for local development.
"""

import time
from typing import Dict, Tuple

from app.core.logging import logger


class SafeStorage:
    """
    Cache storage abstraction using Redis with graceful in-memory fallback
    if Redis is unavailable or offline during local development.
    """

    def __init__(self, redis_url: str):
        self._memory_cache: Dict[str, Tuple[str, float]] = {}
        self._redis = None
        self._redis_available = True
        try:
            import redis
            self._redis = redis.Redis.from_url(
                redis_url,
                decode_responses=True,
                socket_connect_timeout=2.0,
                socket_timeout=2.0,
            )
            # Test connectivity
            self._redis.ping()
        except Exception as e:
            self._redis_available = False
            logger.warning(f"Redis not reachable at {redis_url} ({e}). Using in-memory fallback for OTP/Captcha.")

    def setex(self, key: str, ttl_seconds: int, value: str):
        if self._redis_available and self._redis:
            try:
                self._redis.setex(key, ttl_seconds, value)
                return
            except Exception as e:
                logger.warning(f"Redis setex failed ({e}), using in-memory store.")
                self._redis_available = False
        expiry = time.time() + ttl_seconds
        self._memory_cache[key] = (str(value), expiry)

    def get(self, key: str):
        if self._redis_available and self._redis:
            try:
                return self._redis.get(key)
            except Exception as e:
                logger.warning(f"Redis get failed ({e}), using in-memory store.")
                self._redis_available = False

        item = self._memory_cache.get(key)
        if not item:
            return None
        value, expiry = item
        if time.time() > expiry:
            self._memory_cache.pop(key, None)
            return None
        return value

    def delete(self, key: str):
        if self._redis_available and self._redis:
            try:
                self._redis.delete(key)
                return
            except Exception as e:
                self._redis_available = False
        self._memory_cache.pop(key, None)
