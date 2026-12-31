import { useState, useRef } from "react";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NETRA_Login from "../assets/NETRA-login-page.jpeg";
import { Recaptcha } from "./common/Captchas.jsx";

function Login() {
  const navigate = useNavigate();
  const recaptchaRef = useRef(null);

  const [role, setRole] = useState("Examiner");
  const [officialId, setOfficialId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  const resetCaptcha = () => {
    setCaptchaChecked(false);
    setCaptchaToken("");
    recaptchaRef.current?.reset();
  };

  const handleLogin = async () => {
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

      const result = await response.json();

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
      setLoginError(error.message || "Unable to connect to the server.");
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
    <main className="relative min-h-screen overflow-hidden bg-slate-900">
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center"
        style={{
          backgroundImage: `url(${NETRA_Login})`,
          filter: "blur(2px)",
        }}
      />

      <div className="absolute inset-0 bg-slate-900/30" />

      <header className="relative z-10 flex items-center justify-between px-[4.5%] py-6">
        <div>
          <h1 className="text-2xl font-bold tracking-[0.12em] text-text">
            N.E.T.R.A.
          </h1>

          <p className="mt-1 text-[9px] tracking-wide text-slate-200">
            Nodal Encrypted Transmission & Retrieval for Assessments
          </p>
        </div>

        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-sm text-text/80 transition hover:text-text"
        >
          <ArrowLeft size={15} />
          Back to Home
        </button>
      </header>

      <section className="relative z-10 flex min-h-[calc(100vh-96px)] items-center justify-center px-5 pb-10">
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full max-w-[420px] rounded-lg border border-border bg-surface px-7 py-6 shadow-[0_20px_50px_rgba(0,0,0,0.28)] transition-transform duration-300 ease-out"
        >
          <div className="mb-6 border-b border-border pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent">
                <ShieldCheck size={18} className="text-text" />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-text">
                  Sign in
                </h2>

                <p className="text-xs text-muted">
                  N.E.T.R.A. Secure Examination System
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="portal"
                className="mb-1.5 block text-xs font-medium text-secondary"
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
                className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-secondary outline-none transition focus:border-border focus:ring-1 focus:ring-[#1E4E70]/20"
              >
                <option>Examiner</option>
                <option>Admin</option>
                <option>Centre Superintendent</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="officialId"
                className="mb-1.5 block text-xs font-medium text-secondary"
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
                className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-text outline-none placeholder:text-muted transition focus:border-border focus:ring-1 focus:ring-[#1E4E70]/20"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-secondary"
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
                  className="text-xs text-accent hover:underline"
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
                  className="w-full rounded-md border border-border bg-surface px-3 py-2.5 pr-10 text-sm text-text outline-none placeholder:text-muted transition focus:border-border focus:ring-1 focus:ring-[#1E4E70]/20"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-secondary"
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
              <p className="text-xs font-medium text-error">{loginError}</p>
            )}

            <button
              onClick={handleLogin}
              type="button"
              disabled={!captchaChecked || loading}
              className="w-full rounded-md bg-accent py-2.5 text-sm font-medium text-text transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </div>

          <div className="mt-5 border-t border-border pt-4 text-center">
            <p className="text-[10px] text-muted">Authorized users only</p>

            <p className="mt-1 text-[9px] text-muted">
              N.E.T.R.A. Secure Examination Infrastructure
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;
