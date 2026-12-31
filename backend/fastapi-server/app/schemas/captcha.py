from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class CaptchaResponse(BaseModel):
    captchaId: str
    image: str  # base64 PNG


# Request fields are optional so that the routes can answer a missing one with their own message.
class CodeCheckRequest(BaseModel):
    """The answer to a captcha or an emailed OTP."""

    model_config = ConfigDict(coerce_numbers_to_str=True)

    id: Optional[str] = None
    answer: Optional[str] = None


class RecaptchaRequest(BaseModel):
    token: Optional[str] = None


class RecaptchaResponse(BaseModel):
    success: bool
    message: str


class RecaptchaError(BaseModel):
    success: bool = False
    error: str
    error_codes: Optional[List[str]] = None
