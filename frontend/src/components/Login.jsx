import { useState, useRef } from "react";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import NETRA_Login from "../assets/NETRA-login-page.jpeg";
import { Recaptcha } from "./common/Captchas.jsx";
import Brand from "./common/Brand";
import describeError from "./common/describeError";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const recaptchaRef = useRef(null);

  const [role, setRole] = useState("Examiner");
  const [officialId, setOfficialId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [loginError, setLoginError] = useState(location.state?.message ?? "");
  const [loading, setLoading] = useState(false);

  const resetCaptcha = () => {
    setCaptchaChecked(false);
    setCaptchaToken("");
    recaptchaRef.current?.reset();
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    if (!captchaChecked) {
      setLoginError("Please complete verification.");
      return;
    }

    if (role !== "Examiner") {
      setLoginError(`${role} login is currently unavailable.`);
      return;
    }

    if (!officialId.trim() || !password) {
      setLoginError("Please enter your Examiner ID and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_NODE_API_URL}/api/auth/examiner/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            examinerId: officialId.trim(),
            password: password,
            captchaVerified: true,
            captchaToken: captchaToken,
          }),
        }
      );

      // A proxy or crashed server can answer with a page that isn't JSON.
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        // Reset captcha on failed login attempt for security
        resetCaptcha();
        throw new Error(result.message || "Login failed. Please try again.");
      }

      if (!result.success || !result.data) {
        resetCaptcha();
        throw new Error("Invalid server response.");
      }

      sessionStorage.setItem("netra_examiner", JSON.stringify(result.data));
      // Store JWT token for authenticated API requests
      sessionStorage.setItem("netra_examiner_token", result.token);
      navigate("/examiner/dashboard");
    } catch (error) {
      setLoginError(describeError(error, "Login failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const rotateY = (x / rect.width - 0.5) * 4;
    const rotateX = (y / rect.height - 0.5) * -4;

    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = (e) => {
    e.currentTarget.style.transform =
      "perspective(1000px) rotateX(0deg) rotateY(0deg)";
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-bg">
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center"
        style={{
          backgroundImage: `url(${NETRA_Login})`,
          filter: "blur(2px)",
        }}
      />

      <div className="absolute inset-0 bg-photo-veil" />

      <header className="relative z-10 flex items-center justify-between px-[4.5%] py-6">
        <Brand tagline="Nodal Encrypted Transmission & Retrieval for Assessments" />

        <button
          onClick={() => navigate("/")}
          className="button button--outline button--sm shrink-0 whitespace-nowrap"
        >
          <ArrowLeft size={15} />
          Back to Home
        </button>
      </header>

      <section className="relative z-10 flex min-h-[calc(100vh-96px)] items-center justify-center px-5 pb-10">
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="panel w-full max-w-md px-7 py-6 shadow-2xl transition-transform duration-300 ease-out"
        >
          <div className="mb-6 border-b border-border pb-5">
            <div className="flex items-center gap-3">
              <div className="icon-tile">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h1 className="text-lg font-bold text-text">
                  Sign in
                </h1>

                <p className="text-xs text-secondary">
                  N.E.T.R.A. Secure Examination System
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="portal"
                className="field-label"
              >
                Portal
              </label>

              <select
                id="portal"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setLoginError("");
                  resetCaptcha();
                }}
                className="field"
              >
                <option>Examiner</option>
                <option>Admin</option>
                <option>Centre Superintendent</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="officialId"
                className="field-label"
              >
                Official ID
              </label>

              <input
                id="officialId"
                type="text"
                value={officialId}
                onChange={(e) => {
                  setOfficialId(e.target.value);
                  setLoginError("");
                }}
                placeholder="Enter your official ID"
                className="field"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="field-label mb-0"
                >
                  Password
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setLoginError(
                      "Forgot password functionality is not available yet."
                    )
                  }
                  className="link"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="Enter your password"
                  className="field pr-10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide password" : "Show password"}
                  className="icon-button absolute right-1 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <Recaptcha
              ref={recaptchaRef}
              validated={setCaptchaChecked}
              onTokenChange={setCaptchaToken}
            />

            {loginError && (
              <p role="alert" className="field-error">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={!captchaChecked || loading}
              className="button button--primary w-full"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <div className="mt-5 border-t border-border pt-4 text-center">
            <p className="text-2xs text-secondary">Authorized users only</p>

            <p className="mt-1 text-2xs text-secondary">
              N.E.T.R.A. Secure Examination Infrastructure
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;
