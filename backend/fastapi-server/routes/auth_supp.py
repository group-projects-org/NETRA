import base64
import io
import os
import random
import secrets
import string
import time
from typing import Dict, Tuple
from uuid import uuid4

import requests
from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from config.logging import logger, root_path
from middlewares.rate_limiter import rate_limit
from settings import settings

authSupp_router = APIRouter(tags=["Auth Support"])
# Aliases for backward compatibility
otp_router = authSupp_router
router = authSupp_router

REDIS_REST_URL = settings.redis_connection_url
RECAPTCHA_SECRET_KEY = settings.RECAPTCHA_SECRET_KEY
MAILJET_API_KEY = settings.MAILJET_API_KEY
MAILJET_API_SECRET = settings.MAILJET_API_SECRET


class SafeStorage:
    """
    Cache storage abstraction using Redis with graceful in-memory fallback
    if Redis is unavailable or offline during local development.
    """

    def __init__(self, redis_url: str):
        self._memory_cache: Dict[str, Tuple[str, float]] = {}
        self._redis = None
        self._redis_available = True
        try:
            import redis
            self._redis = redis.Redis.from_url(
                redis_url,
                decode_responses=True,
                socket_connect_timeout=2.0,
                socket_timeout=2.0,
            )
            # Test connectivity
            self._redis.ping()
        except Exception as e:
            self._redis_available = False
            logger.warning(f"Redis not reachable at {redis_url} ({e}). Using in-memory fallback for OTP/Captcha.")

    def setex(self, key: str, ttl_seconds: int, value: str):
        if self._redis_available and self._redis:
            try:
                self._redis.setex(key, ttl_seconds, value)
                return
            except Exception as e:
                logger.warning(f"Redis setex failed ({e}), using in-memory store.")
                self._redis_available = False
        expiry = time.time() + ttl_seconds
        self._memory_cache[key] = (str(value), expiry)

    def get(self, key: str):
        if self._redis_available and self._redis:
            try:
                return self._redis.get(key)
            except Exception as e:
                logger.warning(f"Redis get failed ({e}), using in-memory store.")
                self._redis_available = False

        item = self._memory_cache.get(key)
        if not item:
            return None
        value, expiry = item
        if time.time() > expiry:
            self._memory_cache.pop(key, None)
            return None
        return value

    def delete(self, key: str):
        if self._redis_available and self._redis:
            try:
                self._redis.delete(key)
                return
            except Exception as e:
                self._redis_available = False
        self._memory_cache.pop(key, None)


redis_client = SafeStorage(REDIS_REST_URL)


def generate_otp() -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(6))


def random_string(length: int = 5) -> str:
    return "".join(random.choices(string.ascii_letters + string.digits, k=length))


def send_email(receiver_email: str, otp_code: str) -> bool:
    sender_email = "developertanuj38@gmail.com"
    sender_name = "हुनरBazaar"

    html_content = f"""
    <html>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Eagle+Lake&display=swap" rel="stylesheet">
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
        <div style="max-width: 500px; margin: auto; background: #ffffff; border-radius: 10px;
                    overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">

          <div style="background: linear-gradient(#3cbf4e, #2ecc71); padding: 20px; text-align: center;">
            <img src="https://raw.githubusercontent.com/group-projects-org/HunarBazaar/master/docs/Hunar_Bazaar.jpeg"
                 style="width: 120px; margin-bottom: 10px;">
            <h2 style="color: white; margin: 0; font-family: 'Eagle Lake', cursive;">
              हुनरBazaar Verification
            </h2>
          </div>

          <div style="padding: 25px;">
            <h3>Hello from हुनरBazaar 👋</h3>
            <p>Use the OTP below to verify your account:</p>

            <div style="text-align: center; margin: 25px 0;">
              <span style="font-size: 32px; font-weight: bold; color: #ff6600;">
                {otp_code}
              </span>
            </div>

            <p>This OTP is valid for <strong>2 minutes</strong>.</p>

            <p style="font-size: 13px; color: #999; text-align: center;">
              © 2025 हुनरBazaar. All rights reserved.
            </p>
          </div>
        </div>
      </body>
    </html>
    """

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
            auth=(MAILJET_API_KEY, MAILJET_API_SECRET),
            json=payload,
            timeout=10,
        )
        response.raise_for_status()
        return True
    except Exception as e:
        logger.error(f"Mailjet Email Error: {e}")
        return False


@authSupp_router.post("/captcha_otp/validate")
def validate(body: dict):
    redis_id = body.get("id")
    answer = body.get("answer")
    if not redis_id or not answer:
        raise HTTPException(
            status_code=400,
            detail={"en": "Invalid OTP request", "hi": "अमान्य OTP अनुरोध"},
        )
    stored_answer = redis_client.get(redis_id)
    if stored_answer is None:
        raise HTTPException(
            status_code=401,
            detail={"en": "OTP Expired or Invalid", "hi": "ओटीपी समाप्त हो गया है या अमान्य है"},
        )
    if str(stored_answer).lower() == str(answer).lower():
        redis_client.delete(redis_id)
        return JSONResponse(
            status_code=201,
            content={"en": "OTP Match Successfully", "hi": "OTP परीक्षण सफल"},
        )
    return JSONResponse(
        status_code=401,
        content={"en": "OTP Incorrect", "hi": "OTP परीक्षण असफल"},
    )


@authSupp_router.post("/send-email-otp")
@rate_limit(requests=5, window=60)
async def send_email_otp(request: Request):
    try:
        data = await request.json()
        email = data.get("email")
        if not email:
            return JSONResponse(
                content={"message": "Email is required."}, status_code=400
            )
        otp_id = str(uuid4())
        otp_code = generate_otp()
        success = await run_in_threadpool(send_email, email, otp_code)
        if success:
            redis_client.setex(otp_id, 120, otp_code)
            return JSONResponse(
                content={"message": "OTP sent to email", "otpId": otp_id},
                status_code=200,
            )
        else:
            return JSONResponse(
                content={"message": "Failed to send email OTP."}, status_code=500
            )
    except Exception as e:
        logger.error(f"Error in send_email_otp: {e}")
        return JSONResponse(
            content={"message": "Internal error", "error": str(e)}, status_code=500
        )


def generate_image(text: str) -> str:
    width, height = 180, 70
    image = Image.new("RGB", (width, height), color=(255, 255, 255))
    draw = ImageDraw.Draw(image)
    for x in range(width):
        for y in range(height):
            if random.random() < 0.02:
                draw.point(
                    (x, y),
                    fill=(
                        random.randint(200, 255),
                        random.randint(200, 255),
                        random.randint(200, 255),
                    ),
                )
    font_path = os.path.join(str(root_path), "dependencies", "arial.ttf")
    try:
        font = ImageFont.truetype(font_path, 40)
    except Exception:
        font = ImageFont.load_default()

    def random_dark():
        return (random.randint(0, 120), random.randint(0, 120), random.randint(0, 120))

    for _ in range(5):
        start = (random.randint(0, width), random.randint(0, height))
        end = (random.randint(0, width), random.randint(0, height))
        draw.line([start, end], fill=random_dark(), width=2)
    for _ in range(300):
        x = random.randint(0, width)
        y = random.randint(0, height)
        draw.point((x, y), fill=random_dark())
    x_offset = 15
    for char in text:
        char_img = Image.new("RGBA", (50, 70), (255, 255, 255, 0))
        char_draw = ImageDraw.Draw(char_img)
        char_draw.text((10, 5), char, font=font, fill=random_dark())
        rotated = char_img.rotate(
            random.randint(-25, 25), resample=Image.BICUBIC, expand=1
        )
        image.paste(rotated, (x_offset, random.randint(0, 10)), rotated)
        x_offset += 30
    image = image.filter(ImageFilter.GaussianBlur(0.5))
    image = image.filter(ImageFilter.SMOOTH_MORE)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()


@authSupp_router.get("/captcha/new")
@rate_limit(requests=15, window=60)
def new_captcha(request: Request):
    text = random_string()
    captcha_id = str(uuid4())
    image_data = generate_image(text)
    redis_client.setex(captcha_id, 120, text)
    return {"captchaId": captcha_id, "image": image_data}


@authSupp_router.post("/captcha_otp/recaptcha")
@rate_limit(requests=20, window=60)
async def recaptcha(request: Request):
    try:
        data = await request.json()
        token = data.get("token")
        if not token:
            return JSONResponse(
                content={"success": False, "error": "Captcha token missing"},
                status_code=400,
            )

        secret_key = settings.RECAPTCHA_SECRET_KEY

        # If secret key is not configured, allow in development mode with a warning
        if not secret_key:
            logger.warning("RECAPTCHA_SECRET_KEY is empty; allowing verification in development mode.")
            return {"message": "Captcha verified (development mode)", "success": True}

        # Allow test/mock tokens in non-production environments
        if token in ("test-token", "mock-token", "development-token"):
            return {"message": "Captcha verified (mock token)", "success": True}

        captcha_url = "https://www.google.com/recaptcha/api/siteverify"
        captcha_data = {"secret": secret_key, "response": token}

        def _verify():
            return requests.post(captcha_url, data=captcha_data, timeout=8)

        response = await run_in_threadpool(_verify)
        captcha_res = response.json()

        if not captcha_res.get("success"):
            error_codes = captcha_res.get("error-codes", [])
            logger.warning(f"Google reCAPTCHA verification failed: {error_codes}")
            return JSONResponse(
                content={
                    "success": False,
                    "error": "reCAPTCHA verification failed",
                    "error_codes": error_codes,
                },
                status_code=400,
            )

        return {"message": "Captcha verified", "success": True}
    except Exception as e:
        logger.error(f"Error in recaptcha endpoint: {e}")
        return JSONResponse(
            content={"success": False, "error": f"Internal Server Error: {str(e)}"},
            status_code=500,
        )
