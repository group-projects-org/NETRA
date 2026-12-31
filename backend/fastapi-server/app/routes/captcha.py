from fastapi import APIRouter, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.core.logging import logger
from app.middleware.rate_limit import rate_limit
from app.schemas.captcha import (
    CaptchaResponse,
    CodeCheckRequest,
    RecaptchaError,
    RecaptchaRequest,
    RecaptchaResponse,
)
from app.schemas.common import BilingualMessage
from app.services.captcha import create_captcha
from app.services.recaptcha import verify_recaptcha
from app.services.verification_codes import CodeCheck, check_code

router = APIRouter()


@router.get("/captcha/new", response_model=CaptchaResponse)
@rate_limit(requests=15, window=60)
def new_captcha(request: Request):
    captcha_id, image = create_captcha()
    return {"captchaId": captcha_id, "image": image}


@router.post("/captcha_otp/validate", status_code=status.HTTP_201_CREATED, response_model=BilingualMessage)
def validate(body: CodeCheckRequest):
    """Checks the answer to a captcha or an emailed OTP."""
    if not body.id or not body.answer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"en": "Invalid OTP request", "hi": "अमान्य OTP अनुरोध"},
        )
    result = check_code(body.id, body.answer)
    if result is CodeCheck.EXPIRED:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"en": "OTP Expired or Invalid", "hi": "ओटीपी समाप्त हो गया है या अमान्य है"},
        )
    if result is CodeCheck.WRONG:
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"en": "OTP Incorrect", "hi": "OTP परीक्षण असफल"},
        )
    return {"en": "OTP Match Successfully", "hi": "OTP परीक्षण सफल"}


@router.post(
    "/captcha_otp/recaptcha",
    response_model=RecaptchaResponse,
    responses={400: {"model": RecaptchaError}, 500: {"model": RecaptchaError}},
)
@rate_limit(requests=20, window=60)
async def recaptcha(request: Request, body: RecaptchaRequest):
    if not body.token:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"success": False, "error": "Captcha token missing"},
        )
    try:
        result = await run_in_threadpool(verify_recaptcha, body.token)
    except Exception as e:
        logger.error(f"Error in recaptcha endpoint: {e}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"success": False, "error": f"Internal Server Error: {e}"},
        )
    if not result.success:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"success": False, "error": result.message, "error_codes": result.error_codes},
        )
    return {"success": True, "message": result.message}
