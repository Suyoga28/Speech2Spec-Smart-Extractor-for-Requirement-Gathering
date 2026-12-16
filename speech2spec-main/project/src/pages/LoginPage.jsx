// src/pages/LoginPage.jsx
import { useState } from "react";
import Navbar from "../components/Navbar";

/* ─── Forgot-Password Modal ─────────────────────────────────────────── */
const ForgotPasswordModal = ({ onClose }) => {
  const [step,    setStep]    = useState("input"); // "input" | "sent" | "error"
  const [fpEmail, setFpEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg,  setErrMsg]  = useState("");

  const inputStyle = {
    width: "100%", padding: "10px 13px", boxSizing: "border-box",
    border: "1.5px solid rgba(0,0,0,.15)", borderRadius: 4,
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: ".88rem", color: "#1a1a2e", outline: "none",
    transition: "border-color .2s",
  };

  const handleSend = async () => {
    if (!fpEmail.trim()) { setErrMsg("Please enter your email."); return; }
    setLoading(true);
    setErrMsg("");
    try {
      const res  = await fetch(`${import.meta.env.VITE_API_URL}/forgot-password`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: fpEmail.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setStep("sent");
      } else {
        setErrMsg(data.error || "Something went wrong. Please try again.");
        setStep("error");
      }
    } catch {
      setErrMsg("Could not connect to server. Is the backend running?");
      setStep("error");
    } finally {
      setLoading(false);
    }
  };

  /* ── overlay ── */
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(0,0,0,.55)", backdropFilter: "blur(3px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "20px",
      }}
    >
      {/* card – stop propagation so clicking inside doesn't close */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 8,
          padding: "36px 40px", width: "100%", maxWidth: 380,
          boxShadow: "0 16px 60px rgba(0,0,0,.5)",
          position: "relative",
        }}
      >
        {/* close × */}
        <button
          onClick={onClose}
          style={{
            position: "absolute", top: 14, right: 16,
            background: "none", border: "none",
            fontSize: "1.2rem", cursor: "pointer",
            color: "rgba(0,0,0,.4)", lineHeight: 1,
          }}
          aria-label="Close"
        >
          ✕
        </button>

        {step === "sent" ? (
          /* ── success state ── */
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>📬</div>
            <h3 style={{
              fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800,
              fontSize: "1.35rem", color: "#0a0a0f", marginBottom: 10,
            }}>
              Check your inbox
            </h3>
            <p style={{ fontSize: ".84rem", color: "rgba(0,0,0,.55)", lineHeight: 1.55, marginBottom: 24 }}>
              If <strong>{fpEmail}</strong> is registered, we've sent a password-reset link.
              It may take a minute to arrive — check your spam folder too.
            </p>
            <button
              onClick={onClose}
              style={{
                width: "100%", padding: 11,
                background: "#1a1a2e", color: "#fff",
                border: "none", borderRadius: 4,
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: ".92rem", fontWeight: 700, cursor: "pointer",
              }}
            >
              Got it
            </button>
          </div>
        ) : (
          /* ── input / error state ── */
          <>
            <h3 style={{
              fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800,
              fontSize: "1.35rem", color: "#0a0a0f",
              marginBottom: 8,
            }}>
              Reset your password
            </h3>
            <p style={{ fontSize: ".83rem", color: "rgba(0,0,0,.5)", marginBottom: 22, lineHeight: 1.5 }}>
              Enter the email address linked to your account and we'll send you a reset link.
            </p>

            <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
              Email address
            </label>
            <input
              type="email"
              value={fpEmail}
              onChange={e => { setFpEmail(e.target.value); setErrMsg(""); }}
              onKeyDown={e => e.key === "Enter" && !loading && handleSend()}
              placeholder="you@example.com"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = "#2979ff"}
              onBlur={e  => e.target.style.borderColor = "rgba(0,0,0,.15)"}
              autoFocus
            />

            {errMsg && (
              <p style={{ fontSize: ".78rem", color: "#e53e3e", marginTop: 8 }}>
                {errMsg}
              </p>
            )}

            <button
              onClick={handleSend}
              disabled={loading}
              style={{
                width: "100%", padding: 11, marginTop: 20,
                background: loading ? "#6b7280" : "#1a1a2e",
                color: "#fff", border: "none", borderRadius: 4,
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: ".92rem", fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                transition: "background .2s",
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = "#2979ff"; }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.background = "#1a1a2e"; }}
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>

            <p style={{ textAlign: "center", fontSize: ".8rem", color: "rgba(0,0,0,.45)", marginTop: 14 }}>
              Remembered it?{" "}
              <span onClick={onClose} style={{ color: "#2979ff", cursor: "pointer" }}>
                Back to login
              </span>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

/* ─── Login Page ────────────────────────────────────────────────────── */
const LoginPage = ({ setPage, onLogin }) => {
  const [email,       setEmail]       = useState("");
  const [password,    setPassword]    = useState("");
  const [showPass,    setShowPass]    = useState(false);
  const [error,       setError]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [showForgot,  setShowForgot]  = useState(false);

  const inputStyle = {
    width: "100%", padding: "10px 13px",
    border: "1.5px solid rgba(0,0,0,.15)", borderRadius: 4,
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: ".88rem", color: "#1a1a2e", outline: "none",
    transition: "border-color .2s",
  };

  const handleSubmit = async () => {
    if (!email || !password) { setError("Please fill in all fields."); return; }
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        onLogin({
          name:              data.name  || email,
          email:             data.email || email,
          defaultDocumentId: data.default_document_id || null,
          avatar:            null,
        });
        setError("");
      } else {
        setError(data.error || "Invalid credentials.");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Could not connect to server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}

      <section style={{
        minHeight: "100vh", background: "#0a0a0f",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "100px 20px 40px",
      }}>
        <Navbar setPage={setPage} />

        <div style={{
          background: "#fff", borderRadius: 6,
          padding: "36px 40px", width: "100%", maxWidth: 380,
          boxShadow: "0 8px 40px rgba(0,0,0,.5)",
        }}>
          <h2 style={{
            fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800,
            fontSize: "1.8rem", color: "#0a0a0f",
            marginBottom: 24, textAlign: "center",
          }}>
            Welcome back!
          </h2>

          {/* Email */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
              Username / Email
            </label>
            <input
              type="text"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = "#2979ff"}
              onBlur={e  => e.target.style.borderColor = "rgba(0,0,0,.15)"}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <label style={{ fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e" }}>Password</label>
              {/* ← now opens the modal instead of doing nothing */}
              <span
                onClick={() => setShowForgot(true)}
                style={{ fontSize: ".78rem", color: "#2979ff", cursor: "pointer" }}
              >
                Forgot password?
              </span>
            </div>
            <div style={{ position: "relative" }}>
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !loading && handleSubmit()}
                style={{ ...inputStyle, paddingRight: 36 }}
                onFocus={e => e.target.style.borderColor = "#2979ff"}
                onBlur={e  => e.target.style.borderColor = "rgba(0,0,0,.15)"}
              />
              <span
                onClick={() => setShowPass(p => !p)}
                style={{
                  position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)",
                  cursor: "pointer", fontSize: ".9rem", color: "rgba(0,0,0,.35)",
                }}
              >
                {showPass ? "🙈" : "👁️"}
              </span>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p style={{ fontSize: ".78rem", color: "#e53e3e", marginBottom: 12, textAlign: "center" }}>
              {error}
            </p>
          )}

          {/* Button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = "#2979ff"; }}
            onMouseLeave={e => { if (!loading) e.currentTarget.style.background = "#1a1a2e"; }}
            style={{
              width: "100%", padding: 12,
              background: loading ? "#6b7280" : "#1a1a2e",
              color: "#fff", border: "none", borderRadius: 4,
              fontFamily: "'Space Grotesk', sans-serif", fontSize: ".92rem", fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              marginBottom: 14, transition: "background .2s",
            }}
          >
            {loading ? "Logging in…" : "Log in"}
          </button>

          <p style={{ textAlign: "center", fontSize: ".81rem", color: "rgba(0,0,0,.55)" }}>
            Don't have an account?{" "}
            <span onClick={() => setPage("signup")} style={{ color: "#2979ff", cursor: "pointer" }}>
              Sign up
            </span>
          </p>
        </div>
      </section>
    </>
  );
};

export default LoginPage;