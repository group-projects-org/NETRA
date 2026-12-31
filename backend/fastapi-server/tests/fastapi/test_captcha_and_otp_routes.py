"""
Captcha, OTP and reCAPTCHA endpoints. Mailjet and Google are replaced; Redis falls back to memory.
"""

import base64
import itertools
import time
from unittest.mock import patch

import pytest
import requests

from app.core.config import settings
from app.services import verification_codes
from app.services.storage import SafeStorage

client_numbers = itertools.count(1)


@pytest.fixture(autouse=True)
def memory_storage(monkeypatch):
    with patch("redis.Redis.from_url", side_effect=ConnectionError("no redis in tests")):
        monkeypatch.setattr(verification_codes, "storage", SafeStorage("redis://unused"))


@pytest.fixture(params=["/api", ""])
def post(request, client):
    """Posts JSON to a path, with and without the /api prefix, from a new client address."""
    headers = {"X-Forwarded-For": f"10.1.0.{next(client_numbers)}"}
    return lambda path, body: client.post(request.param + path, json=body, headers=headers)


def reply(status=200, body=None):
    response = requests.Response()
    response.status_code = status
    response.json = lambda: body or {}
    return patch("requests.post", return_value=response)


class TestCaptcha:
    @pytest.fixture
    def captcha_id(self, client):
        with patch("app.services.captcha.random_string", return_value="aB3xY"):
            response = client.get("/api/captcha/new", headers={"X-Forwarded-For": f"10.2.0.{next(client_numbers)}"})
        assert response.status_code == 200
        assert base64.b64decode(response.json()["image"]).startswith(b"\x89PNG")
        return response.json()["captchaId"]

    def test_correct_answer_ignores_case_and_works_once(self, post, captcha_id):
        assert post("/captcha_otp/validate", {"id": captcha_id, "answer": "Ab3Xy"}).status_code == 201

        again = post("/captcha_otp/validate", {"id": captcha_id, "answer": "Ab3Xy"})
        assert again.status_code == 401
        assert again.json()["detail"]["en"] == "OTP Expired or Invalid"

    def test_wrong_answer_can_be_corrected(self, post, captcha_id):
        wrong = post("/captcha_otp/validate", {"id": captcha_id, "answer": "zzzzz"})
        assert (wrong.status_code, wrong.json()["en"]) == (401, "OTP Incorrect")
        assert post("/captcha_otp/validate", {"id": captcha_id, "answer": "aB3xY"}).status_code == 201

    def test_answer_expires_after_two_minutes(self, post, captcha_id):
        later = time.time() + 121
        with patch("app.services.storage.time.time", return_value=later):
            assert post("/captcha_otp/validate", {"id": captcha_id, "answer": "aB3xY"}).status_code == 401

    @pytest.mark.parametrize("body", [{}, {"id": "x"}, {"answer": "x"}, {"id": None, "answer": ""}])
    def test_incomplete_request(self, post, body):
        response = post("/captcha_otp/validate", body)
        assert (response.status_code, response.json()["detail"]["en"]) == (400, "Invalid OTP request")


class TestEmailOtp:
    def test_emailed_code_is_accepted_as_text_or_number(self, post):
        for convert in (str, int):
            with reply() as mailjet, patch("app.services.otp.generate_otp", return_value="123456"):
                sent = post("/send-email-otp", {"email": "someone@example.com"})
            assert sent.status_code == 200
            message = mailjet.call_args.kwargs["json"]["Messages"][0]
            assert message["To"] == [{"Email": "someone@example.com"}]
            assert "123456" in message["HTMLPart"] and "$otp_code" not in message["HTMLPart"]

            answer = {"id": sent.json()["otpId"], "answer": convert("123456")}
            assert post("/captcha_otp/validate", answer).status_code == 201

    def test_email_that_cannot_be_sent(self, post):
        for failure in (reply(401), patch("requests.post", side_effect=requests.ConnectionError("offline"))):
            with failure:
                response = post("/send-email-otp", {"email": "someone@example.com"})
            assert (response.status_code, response.json()) == (500, {"message": "Failed to send email OTP."})

    def test_missing_email(self, post):
        response = post("/send-email-otp", {})
        assert (response.status_code, response.json()) == (400, {"message": "Email is required."})

    def test_sixth_request_in_a_minute_is_refused(self, post):
        assert [post("/send-email-otp", {}).status_code for _ in range(6)] == [400] * 5 + [429]


class TestRecaptcha:
    @pytest.fixture(autouse=True)
    def secret_key(self, monkeypatch):
        monkeypatch.setattr(settings, "RECAPTCHA_SECRET_KEY", "secret")

    def test_token_accepted_by_google(self, post):
        with reply(body={"success": True}) as google:
            response = post("/captcha_otp/recaptcha", {"token": "abc"})
        assert (response.status_code, response.json()) == (200, {"success": True, "message": "Captcha verified"})
        assert google.call_args.kwargs["data"] == {"secret": "secret", "response": "abc"}

    def test_token_refused_by_google(self, post):
        with reply(body={"success": False, "error-codes": ["timeout-or-duplicate"]}):
            response = post("/captcha_otp/recaptcha", {"token": "abc"})
        assert response.status_code == 400
        assert response.json() == {
            "success": False,
            "error": "reCAPTCHA verification failed",
            "error_codes": ["timeout-or-duplicate"],
        }

    def test_google_unreachable(self, post):
        with patch("requests.post", side_effect=requests.ConnectionError("offline")):
            response = post("/captcha_otp/recaptcha", {"token": "abc"})
        assert (response.status_code, response.json()["success"]) == (500, False)

    def test_missing_token(self, post):
        response = post("/captcha_otp/recaptcha", {})
        assert (response.status_code, response.json()["error"]) == (400, "Captcha token missing")

    def test_without_a_secret_key_every_token_is_accepted(self, post, monkeypatch):
        monkeypatch.setattr(settings, "RECAPTCHA_SECRET_KEY", "")
        with patch("requests.post") as google:
            assert post("/captcha_otp/recaptcha", {"token": "anything"}).json()["success"] is True
        google.assert_not_called()
