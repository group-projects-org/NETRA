import { useState, useEffect, useRef, forwardRef } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import axios from "axios";
import { FiRefreshCw } from "react-icons/fi";
import { HiCheck } from "react-icons/hi";

const FASTAPI_BASE_URL = import.meta.env.VITE_FASTAPI_API_URL || "http://localhost:8000";
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

const CodeCaptcha = ({ validated, isActive, t }) => {
  const [captchaImg, setCaptchaImg] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [answer, setAnswer] = useState("");
  const [isValid, setIsValid] = useState(false);

  const loadCaptcha = async () => {
    if (!isActive || isValid) return;
    try {
      const res = await axios.get(`${FASTAPI_BASE_URL}/api/captcha/new`);
      const data = res.data;
      setCaptchaId(data.captchaId);
      setCaptchaImg("data:image/png;base64," + data.image);
      setAnswer("");
    } catch (err) {
      console.error("Error loading captcha:", err);
    }
  };

  const validateCaptcha = async () => {
    try {
      await axios.post(`${FASTAPI_BASE_URL}/api/captcha_otp/validate`, {
        id: captchaId,
        answer: answer,
      });
      validated(true);
      setIsValid(true);
      setAnswer("Captcha Validated");
      return true;
    } catch (err) {
      console.error("Error validating captcha:", err);
      return false;
    }
  };

  useEffect(() => {
    loadCaptcha();
  }, [isActive]);

  useEffect(() => {
    if (answer.length === 5) validateCaptcha();
  }, [answer]);

  const placeholderText = t ? t("enter_captcha", { ns: "other_common" }) : "Enter CAPTCHA";

  return (
    <div className="flex flex-col md:flex-row mb-1 items-center justify-center gap-2">
      <div className="flex w-full gap-2 md:w-[55%] items-center">
        {captchaImg ? (
          <img
            src={captchaImg}
            alt="captcha"
            title="Captcha"
            className="cursor-not-allowed w-full h-[45px] rounded-2xl mb-2.5"
          />
        ) : (
          <div className="w-full h-[45px] rounded-2xl bg-gray-300 animate-pulse mb-2.5"></div>
        )}
        {isValid ? (
          <HiCheck
            className="cursor-pointer text-success text-2xl p-2 rounded-[10px] h-[45px] w-[45px] mb-2.5"
            title="CAPTCHA Validated"
          />
        ) : (
          <FiRefreshCw
            onClick={loadCaptcha}
            className="cursor-pointer text-error text-2xl p-2 rounded-[10px] h-[45px] w-[45px] mb-2.5"
            title="Refresh CAPTCHA"
          />
        )}
      </div>
      <div className="input-box w-full md:w-[45%] disabled:cursor-not-allowed">
        <input
          type="text"
          disabled={isValid}
          value={answer}
          maxLength={5}
          placeholder={placeholderText}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </div>
    </div>
  );
};

const Recaptcha = forwardRef(({ validated, onTokenChange }, ref) => {
  const innerRef = useRef(null);
  const activeRef = ref || innerRef;
  const [verifying, setVerifying] = useState(false);

  const handleCaptcha = async (token) => {
    if (onTokenChange) onTokenChange(token || "");

    // User unchecked or captcha timed out
    if (!token) {
      validated(false);
      return;
    }

    try {
      setVerifying(true);
      const res = await axios.post(
        `${FASTAPI_BASE_URL}/api/captcha_otp/recaptcha`,
        { token },
        { timeout: 10000 }
      );

      if (res.data && res.data.success) {
        validated(true);
      } else {
        validated(false);
        activeRef.current?.reset();
      }
    } catch (error) {
      console.error(
        "Error verifying reCAPTCHA:",
        error.response?.data || error.message
      );
      validated(false);
      activeRef.current?.reset();
    } finally {
      setVerifying(false);
    }
  };

  const handleExpired = () => {
    validated(false);
    if (onTokenChange) onTokenChange("");
  };

  const handleErrored = () => {
    validated(false);
    if (onTokenChange) onTokenChange("");
  };

  if (!RECAPTCHA_SITE_KEY) {
    return (
      <div className="mb-3 p-2.5 rounded-md border border-warning/50 bg-warning/10 text-warning text-xs text-center">
        reCAPTCHA site key not found. Please set{" "}
        <code className="font-semibold">VITE_RECAPTCHA_SITE_KEY</code> in frontend .env.
      </div>
    );
  }

  return (
    <div className="mb-3 flex flex-col items-center justify-center">
      <ReCAPTCHA
        ref={activeRef}
        sitekey={RECAPTCHA_SITE_KEY}
        onChange={handleCaptcha}
        onExpired={handleExpired}
        onErrored={handleErrored}
      />
      {verifying && (
        <span className="text-[10px] text-muted mt-1 animate-pulse">
          Verifying captcha...
        </span>
      )}
    </div>
  );
});

Recaptcha.displayName = "Recaptcha";

export { CodeCaptcha, Recaptcha };
