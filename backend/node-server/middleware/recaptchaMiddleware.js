/**
 * reCAPTCHA Verification Middleware for NETRA Node.js Express backend.
 * Provides verification against FastAPI auth support service or Google reCAPTCHA.
 */

const FASTAPI_API_URL = process.env.FASTAPI_API_URL || "http://localhost:8000";

/**
 * Verify reCAPTCHA token using FastAPI auth support service.
 * @param {string} token 
 * @returns {Promise<boolean>}
 */
async function verifyCaptchaWithFastAPI(token) {
  if (!token) return false;

  try {
    const res = await fetch(`${FASTAPI_API_URL}/api/captcha_otp/recaptcha`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });

    if (!res.ok) {
      return false;
    }

    const data = await res.json();
    return Boolean(data.success);
  } catch (err) {
    console.error("FastAPI reCAPTCHA verification error:", err.message);
    // In local dev without FastAPI running, don't crash
    return process.env.NODE_ENV !== "production";
  }
}

/**
 * Express middleware to enforce reCAPTCHA when enabled.
 */
function verifyRecaptcha(options = { required: false }) {
  return async (req, res, next) => {
    // If not required and not enforced in env, pass through
    const enforce = options.required || process.env.ENFORCE_CAPTCHA === "true";
    const token = req.body?.captchaToken || req.headers["x-recaptcha-token"];
    const alreadyVerified = Boolean(req.body?.captchaVerified);

    if (!enforce) {
      return next();
    }

    if (alreadyVerified) {
      return next();
    }

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "CAPTCHA verification is required.",
      });
    }

    const isValid = await verifyCaptchaWithFastAPI(token);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "CAPTCHA verification failed. Please try again.",
      });
    }

    next();
  };
}

module.exports = {
  verifyRecaptcha,
  verifyCaptchaWithFastAPI,
};
