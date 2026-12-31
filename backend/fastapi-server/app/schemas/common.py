from pydantic import BaseModel


class MessageResponse(BaseModel):
    success: bool
    message: str


class BilingualMessage(BaseModel):
    en: str
    hi: str
