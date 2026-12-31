"""
One-time passwords sent by email.
"""

import secrets
from typing import Optional

from app.services.email import send_otp_email
from app.services.verification_codes import save_code


def generate_otp() -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(6))


def send_otp(email: str) -> Optional[str]:
    """Emails a new OTP and returns its id, or None if the email could not be sent."""
    otp_code = generate_otp()
    if not send_otp_email(email, otp_code):
        return None
    return save_code(otp_code)
