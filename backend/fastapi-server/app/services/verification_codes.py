"""
Codes a user has to type back: captcha texts and emailed OTPs.
Each code is valid for two minutes and can be used once.
"""

from enum import Enum
from uuid import uuid4

from app.core.config import settings
from app.services.storage import SafeStorage

CODE_TTL_SECONDS = 120

storage = SafeStorage(settings.redis_connection_url)


class CodeCheck(Enum):
    CORRECT = "correct"
    WRONG = "wrong"
    EXPIRED = "expired"  # also when the id is unknown or the code was already used


def save_code(code: str) -> str:
    """Stores a code and returns the id needed to check it."""
    code_id = str(uuid4())
    storage.setex(code_id, CODE_TTL_SECONDS, code)
    return code_id


def check_code(code_id: str, answer: str) -> CodeCheck:
    """Compares an answer with the stored code, ignoring case. A correct answer uses the code up."""
    code = storage.get(code_id)
    if code is None:
        return CodeCheck.EXPIRED
    if code.lower() != answer.lower():
        return CodeCheck.WRONG
    storage.delete(code_id)
    return CodeCheck.CORRECT
