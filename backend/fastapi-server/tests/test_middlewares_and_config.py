"""
Tests for Settings, Logging, and Middlewares (Rate Limiter & Request Logger).
Direct async dispatch tests avoiding anyio/starlette testclient bug on Python 3.14.
"""

import asyncio
import sys
import time
from pathlib import Path
from unittest.mock import MagicMock, patch

# Ensure backend/fastapi-server is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from starlette.requests import Request
from starlette.responses import Response

from config.logging import ColoredConsoleFormatter, JSONFormatter, get_logger, setup_logging
from middlewares.rate_limiter import (
    InMemoryRateLimiter,
    RateLimitMiddleware,
    get_client_ip,
    rate_limit,
)
from middlewares.request_logger import RequestLoggingMiddleware
from settings import Settings, get_settings


# ---------------------------------------------------------------------------
# Settings Tests
# ---------------------------------------------------------------------------
def test_settings_defaults():
    settings = Settings()
    assert settings.APP_NAME == "NETRA API"
    assert settings.PORT == 8000
    assert isinstance(settings.ALLOWED_ORIGINS, list)
    assert "http://localhost:5173" in settings.ALLOWED_ORIGINS
    assert settings.redis_connection_url.startswith("redis://")
    assert settings.is_development is True


def test_settings_allowed_origins_parsing():
    settings_str = Settings(ALLOWED_ORIGINS="http://example.com, https://netra.ai")
    assert settings_str.ALLOWED_ORIGINS == ["http://example.com", "https://netra.ai"]

    settings_json = Settings(ALLOWED_ORIGINS='["http://alpha.com", "http://beta.com"]')
    assert settings_json.ALLOWED_ORIGINS == ["http://alpha.com", "http://beta.com"]


# ---------------------------------------------------------------------------
# Logging Tests
# ---------------------------------------------------------------------------
def test_setup_logging_text_and_json():
    logger = setup_logging(log_level="DEBUG", log_format="text")
    assert logger.name == "netra"
    assert get_logger("custom").name == "custom"

    json_logger = setup_logging(log_level="INFO", log_format="json")
    assert json_logger is not None


def test_formatters():
    import logging
    record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname="test.py",
        lineno=10,
        msg="Test log message",
        args=(),
        exc_info=None,
    )
    colored_out = ColoredConsoleFormatter().format(record)
    assert "Test log message" in colored_out

    json_out = JSONFormatter().format(record)
    assert '"message": "Test log message"' in json_out
    assert '"level": "INFO"' in json_out


# ---------------------------------------------------------------------------
# Rate Limiter Unit Tests
# ---------------------------------------------------------------------------
def test_in_memory_rate_limiter():
    limiter = InMemoryRateLimiter()
    key = "test_client_ip"

    # Allow up to 3 requests in a 10s window
    allowed1, remaining1, _, _ = limiter.is_allowed_sync(key, max_requests=3, window_seconds=10)
    assert allowed1 is True
    assert remaining1 == 2

    allowed2, remaining2, _, _ = limiter.is_allowed_sync(key, max_requests=3, window_seconds=10)
    assert allowed2 is True
    assert remaining2 == 1

    allowed3, remaining3, _, _ = limiter.is_allowed_sync(key, max_requests=3, window_seconds=10)
    assert allowed3 is True
    assert remaining3 == 0

    # 4th request must be rejected
    allowed4, remaining4, reset_time, retry_after = limiter.is_allowed_sync(
        key, max_requests=3, window_seconds=10
    )
    assert allowed4 is False
    assert remaining4 == 0
    assert retry_after >= 1


def test_rate_limiter_window_expiry():
    limiter = InMemoryRateLimiter()
    key = "expiry_test"

    # Limit: 1 request per 1 second
    allowed1, _, _, _ = limiter.is_allowed_sync(key, max_requests=1, window_seconds=1)
    assert allowed1 is True

    # Immediate next is blocked
    allowed2, _, _, _ = limiter.is_allowed_sync(key, max_requests=1, window_seconds=1)
    assert allowed2 is False

    # Wait for window to expire
    time.sleep(1.1)

    allowed3, _, _, _ = limiter.is_allowed_sync(key, max_requests=1, window_seconds=1)
    assert allowed3 is True


# ---------------------------------------------------------------------------
# RateLimitMiddleware Tests
# ---------------------------------------------------------------------------
def test_rate_limit_middleware_dispatch():
    async def run():
        limiter = InMemoryRateLimiter()
        mw = RateLimitMiddleware(
            app=None,
            requests_per_window=2,
            window_seconds=10,
            exempt_paths={"/exempt"},
            limiter=limiter,
        )

        async def dummy_endpoint(req):
            return Response("ok", status_code=200)

        scope = {
            "type": "http",
            "method": "GET",
            "path": "/api/test",
            "headers": [],
            "client": ("192.168.1.100", 8080),
        }
        req = Request(scope)

        res1 = await mw.dispatch(req, dummy_endpoint)
        assert res1.status_code == 200
        assert res1.headers["X-RateLimit-Limit"] == "2"
        assert res1.headers["X-RateLimit-Remaining"] == "1"

        # 2nd request -> Allowed
        res2 = await mw.dispatch(req, dummy_endpoint)
        assert res2.status_code == 200
        assert res2.headers["X-RateLimit-Remaining"] == "0"

        # 3rd request -> Blocked with 429
        res3 = await mw.dispatch(req, dummy_endpoint)
        assert res3.status_code == 429
        assert "Retry-After" in res3.headers

        # Exempt path -> Always Allowed
        exempt_scope = {
            "type": "http",
            "method": "GET",
            "path": "/exempt",
            "headers": [],
            "client": ("192.168.1.100", 8080),
        }
        for _ in range(5):
            res_ex = await mw.dispatch(Request(exempt_scope), dummy_endpoint)
            assert res_ex.status_code == 200

    asyncio.run(run())


# ---------------------------------------------------------------------------
# RequestLoggingMiddleware Tests
# ---------------------------------------------------------------------------
def test_request_logging_middleware_dispatch():
    async def run():
        mw = RequestLoggingMiddleware(app=None)

        async def dummy_endpoint(req):
            return Response("ok", status_code=200)

        scope = {
            "type": "http",
            "method": "GET",
            "path": "/api/users",
            "headers": [],
            "client": ("127.0.0.1", 5000),
        }
        req = Request(scope)
        res = await mw.dispatch(req, dummy_endpoint)
        assert res.status_code == 200
        assert "X-Process-Time" in res.headers
        assert res.headers["X-Process-Time"].endswith("ms")

    asyncio.run(run())


# ---------------------------------------------------------------------------
# Client IP Extraction Tests
# ---------------------------------------------------------------------------
def test_get_client_ip_headers():
    # CF-Connecting-IP
    req_cf = Request({
        "type": "http",
        "headers": [(b"cf-connecting-ip", b"203.0.113.195")],
    })
    assert get_client_ip(req_cf) == "203.0.113.195"

    # X-Forwarded-For
    req_xff = Request({
        "type": "http",
        "headers": [(b"x-forwarded-for", b"198.51.100.1, 10.0.0.1")],
    })
    assert get_client_ip(req_xff) == "198.51.100.1"

    # X-Real-IP
    req_real = Request({
        "type": "http",
        "headers": [(b"x-real-ip", b"192.0.2.1")],
    })
    assert get_client_ip(req_real) == "192.0.2.1"


# ---------------------------------------------------------------------------
# reCAPTCHA Route Tests
# ---------------------------------------------------------------------------
def test_recaptcha_route_validation():
    from routes.auth_supp import recaptcha

    async def run():
        # Missing token -> 400
        req_missing = Request({"type": "http", "method": "POST", "path": "/api/captcha_otp/recaptcha", "headers": []})
        req_missing._json = {}
        res = await recaptcha(req_missing)
        assert res.status_code == 400

        # Mock / Test token -> 200 success
        req_mock = Request({"type": "http", "method": "POST", "path": "/api/captcha_otp/recaptcha", "headers": []})
        req_mock._json = {"token": "test-token"}
        res_ok = await recaptcha(req_mock)
        assert isinstance(res_ok, dict)
        assert res_ok.get("success") is True

    asyncio.run(run())


if __name__ == "__main__":
    test_settings_defaults()
    print("test_settings_defaults: PASS")
    test_settings_allowed_origins_parsing()
    print("test_settings_allowed_origins_parsing: PASS")
    test_setup_logging_text_and_json()
    print("test_setup_logging_text_and_json: PASS")
    test_formatters()
    print("test_formatters: PASS")
    test_in_memory_rate_limiter()
    print("test_in_memory_rate_limiter: PASS")
    test_rate_limiter_window_expiry()
    print("test_rate_limiter_window_expiry: PASS")
    test_rate_limit_middleware_dispatch()
    print("test_rate_limit_middleware_dispatch: PASS")
    test_request_logging_middleware_dispatch()
    print("test_request_logging_middleware_dispatch: PASS")
    test_get_client_ip_headers()
    print("test_get_client_ip_headers: PASS")
    test_recaptcha_route_validation()
    print("test_recaptcha_route_validation: PASS")
    print("\nALL 10 TESTS PASSED SUCCESSFULLY!")
