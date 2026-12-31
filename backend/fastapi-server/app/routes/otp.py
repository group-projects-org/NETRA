from fastapi import APIRouter, Request, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.middleware.rate_limit import rate_limit
from app.schemas.otp import EmailOtpRequest, EmailOtpResponse
from app.services.otp import send_otp

router = APIRouter()


@router.post("/send-email-otp", response_model=EmailOtpResponse)
@rate_limit(requests=5, window=60)
async def send_email_otp(request: Request, body: EmailOtpRequest):
    if not body.email:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST, content={"message": "Email is required."}
        )
    otp_id = await run_in_threadpool(send_otp, body.email)
    if otp_id is None:
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"message": "Failed to send email OTP."},
        )
    return {"message": "OTP sent to email", "otpId": otp_id}
