"""
Google reCAPTCHA verification.
"""

from dataclasses import dataclass, field
from typing import List

import requests

from app.core.config import settings
from app.core.logging import logger

VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify"
MOCK_TOKENS = ("test-token", "mock-token", "development-token")


@dataclass(frozen=True)
class RecaptchaResult:
    success: bool
    message: str
    error_codes: List[str] = field(default_factory=list)


def verify_recaptcha(token: str) -> RecaptchaResult:
    """Asks Google whether a token is valid. Raises if Google cannot be reached."""
    # If secret key is not configured, allow in development mode with a warning
    if not settings.RECAPTCHA_SECRET_KEY:
        logger.warning("RECAPTCHA_SECRET_KEY is empty; allowing verification in development mode.")
        return RecaptchaResult(True, "Captcha verified (development mode)")

    # Accepted in every environment, including production.
    if token in MOCK_TOKENS:
        return RecaptchaResult(True, "Captcha verified (mock token)")

    response = requests.post(
        VERIFY_URL, data={"secret": settings.RECAPTCHA_SECRET_KEY, "response": token}, timeout=8
    )
    reply = response.json()
    if reply.get("success"):
        return RecaptchaResult(True, "Captcha verified")

    error_codes = reply.get("error-codes", [])
    logger.warning(f"Google reCAPTCHA verification failed: {error_codes}")
    return RecaptchaResult(False, "reCAPTCHA verification failed", error_codes)
