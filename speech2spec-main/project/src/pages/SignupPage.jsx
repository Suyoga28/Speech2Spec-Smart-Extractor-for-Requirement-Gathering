// src/pages/SignupPage.jsx
import { useState } from "react";
import Navbar from "../components/Navbar";

const SignupPage = ({ setPage, onLogin }) => {
  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [showPass,  setShowPass]  = useState(false);
  const [agreed,    setAgreed]    = useState(false);
  const [error,     setError]     = useState("");

  const inputStyle = {
    width: "100%", padding: "10px 13px",
    border: "1.5px solid rgba(0,0,0,.15)", borderRadius: 4,
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: ".88rem", color: "#1a1a2e", outline: "none",
    transition: "border-color .2s",
  };
  const onFocus = e => e.target.style.borderColor = "#2979ff";
  const onBlur  = e => e.target.style.borderColor = "rgba(0,0,0,.15)";

  const handleSubmit = async () => {
  if (!firstName || !email || !password) {
    setError("Please fill in all required fields.");
    return;
  }

  if (!agreed) {
    setError("Please agree to the terms of use.");
    return;
  }

  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: `${firstName}${lastName ? " " + lastName : ""}`,
        email: email,
        password: password,
      }),
    });

    const data = await response.json();
    console.log(data);

   if (response.ok) {
  // ✅ Signup successful → go to login page
  setPage("login");
  setError("");
} else {
  setError(data.error || "Signup failed");
}


  } catch (err) {
    console.error(err);
    setError("Server error");
  }
};
  return (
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
          Create account
        </h2>

        {/* First name */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
            First name
          </label>
          <input autoFocus type="text" value={firstName}
            onChange={e => setFirstName(e.target.value)}
            style={inputStyle} onFocus={onFocus} onBlur={onBlur}
          />
        </div>

        {/* Last name */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
            Last name{" "}
            <span style={{ fontWeight: 400, color: "rgba(0,0,0,.4)", fontSize: ".78rem" }}>(Optional)</span>
          </label>
          <input type="text" value={lastName}
            onChange={e => setLastName(e.target.value)}
            style={inputStyle} onFocus={onFocus} onBlur={onBlur}
          />
        </div>

        {/* Email */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
            Username / Email
          </label>
          <input type="email" value={email}
            onChange={e => setEmail(e.target.value)}
            style={inputStyle} onFocus={onFocus} onBlur={onBlur}
          />
        </div>

        {/* Password */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#1a1a2e", marginBottom: 6 }}>
            Password
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPass ? "text" : "password"} value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ ...inputStyle, paddingRight: 36 }}
              onFocus={onFocus} onBlur={onBlur}
            />
            <span onClick={() => setShowPass(p => !p)} style={{
              position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)",
              cursor: "pointer", fontSize: ".9rem", color: "rgba(0,0,0,.35)",
            }}>
              {showPass ? "🙈" : "👁️"}
            </span>
          </div>
        </div>

        {/* Terms */}
        <div style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          marginBottom: 16, fontSize: ".81rem",
          color: "rgba(0,0,0,.6)", lineHeight: 1.55,
        }}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
            style={{ width: 14, height: 14, marginTop: 3, flexShrink: 0, accentColor: "#2979ff", cursor: "pointer" }}
          />
          <span>
            I agree with{" "}
            <span style={{ color: "#2979ff", cursor: "pointer" }}>terms of use</span>{" "}
            and{" "}
            <span style={{ color: "#2979ff", cursor: "pointer" }}>privacy policy</span>.
          </span>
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
          onMouseEnter={e => e.currentTarget.style.background = "#2979ff"}
          onMouseLeave={e => e.currentTarget.style.background = "#1a1a2e"}
          style={{
            width: "100%", padding: 12, background: "#1a1a2e", color: "#fff",
            border: "none", borderRadius: 4,
            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".92rem", fontWeight: 700,
            cursor: "pointer", marginBottom: 14, transition: "background .2s",
          }}
        >
          Sign up
        </button>

        <p style={{ textAlign: "center", fontSize: ".81rem", color: "rgba(0,0,0,.55)" }}>
          Already have an account?{" "}
          <span onClick={() => setPage("login")} style={{ color: "#2979ff", cursor: "pointer" }}>
            Log in
          </span>
        </p>
      </div>
    </section>
  );
};

export default SignupPage;