const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../db");
const jwt = require("jsonwebtoken");
const { verifyCaptchaWithFastAPI } = require("../middleware/recaptchaMiddleware");
const router = express.Router();

// Proxy / bridge endpoint for reCAPTCHA verification via FastAPI
router.post("/recaptcha/verify", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Captcha token is required.",
      });
    }

    const isValid = await verifyCaptchaWithFastAPI(token);
    if (isValid) {
      return res.status(200).json({
        success: true,
        message: "Captcha verified successfully.",
      });
    }

    return res.status(400).json({
      success: false,
      message: "reCAPTCHA verification failed.",
    });
  } catch (error) {
    console.error("reCAPTCHA route error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during verification.",
    });
  }
});

// Examiner Login API
router.post("/examiner/login", async (req, res) => {
  try {
    const { examinerId, password, captchaToken, captchaVerified } = req.body;

    // Validate input (Preserve credentials check first for test compliance)
    if (!examinerId?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Examiner ID and password are required.",
      });
    }

    // Optional / Environment-enforced CAPTCHA verification
    if (process.env.ENFORCE_CAPTCHA === "true" && !captchaVerified) {
      if (!captchaToken) {
        return res.status(400).json({
          success: false,
          message: "Please complete the CAPTCHA verification.",
        });
      }

      const isCaptchaValid = await verifyCaptchaWithFastAPI(captchaToken);
      if (!isCaptchaValid) {
        return res.status(400).json({
          success: false,
          message: "reCAPTCHA verification failed.",
        });
      }
    }

    // Find examiner in database
    const [rows] = await db.execute(
      `SELECT id, examiner_id, full_name, email,
              password_hash, must_change_password, account_status
       FROM examiners
       WHERE examiner_id = ?`,
      [examinerId.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid Examiner ID or password.",
      });
    }

    const examiner = rows[0];

    // Check account status
    if (examiner.account_status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active. Please contact the administrator.",
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(
      password,
      examiner.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid Examiner ID or password.",
      });
    }
   // Generate JWT token after successful authentication
   const token = jwt.sign( {
    id: examiner.id,
    examinerId: examiner.examiner_id,
    role: "EXAMINER",
    }, process.env.JWT_SECRET,
   {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  }); 

    return res.status(200).json({
    success: true,
    message: "Login successful.",
    token,
    data: {
    id: examiner.id,
    examinerId: examiner.examiner_id,
    fullName: examiner.full_name,
    email: examiner.email,
    mustChangePassword: Boolean(examiner.must_change_password),
    },
    });

  } catch (error) {
    console.error("Examiner Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login. Please try again.",
    });
  }
});

module.exports = router;
