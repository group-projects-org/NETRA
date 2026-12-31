from typing import Optional

from pydantic import BaseModel


class EmailOtpRequest(BaseModel):
    email: Optional[str] = None


class EmailOtpResponse(BaseModel):
    message: str
    otpId: str
