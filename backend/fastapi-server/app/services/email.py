"""
Sends email through Mailjet.
"""

from pathlib import Path
from string import Template

import requests

from app.core.config import settings
from app.core.logging import logger

OTP_EMAIL = Template(
    (Path(__file__).resolve().parents[1] / "templates" / "otp_email.html").read_text(encoding="utf-8")
)


def send_otp_email(receiver_email: str, otp_code: str) -> bool:
    sender_email = "developertanuj38@gmail.com"
    sender_name = "हुनरBazaar"

    html_content = OTP_EMAIL.substitute(otp_code=otp_code)
    payload = {
        "Messages": [
            {
                "From": {"Email": sender_email, "Name": sender_name},
                "To": [{"Email": receiver_email}],
                "Subject": "हुनरBazaar OTP Verification",
                "HTMLPart": html_content,
            }
        ]
    }

    try:
        response = requests.post(
            "https://api.mailjet.com/v3.1/send",
            auth=(settings.MAILJET_API_KEY, settings.MAILJET_API_SECRET),
            json=payload,
            timeout=10,
        )
        response.raise_for_status()
        return True
    except Exception as e:
        logger.error(f"Mailjet Email Error: {e}")
        return False
