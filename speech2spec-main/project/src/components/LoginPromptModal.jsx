// src/components/LoginPromptModal.jsx
import { useState, useEffect } from "react";

const LoginPromptModal = ({ onLogin, onClose }) => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 200,
          background: "rgba(0,0,0,.65)",
          backdropFilter: "blur(4px)",
          animation: "fadeIn .2s ease",
        }}
      />
      {/* Modal card */}
      <div style={{
        position: "fixed",
        top: isMobile ? "auto" : "50%",
        bottom: isMobile ? 0 : "auto",
        left: isMobile ? 0 : "50%",
        right: isMobile ? 0 : "auto",
        transform: isMobile ? "none" : "translate(-50%, -50%)",
        zIndex: 201,
        background: "#fff",
        borderRadius: isMobile ? "20px 20px 0 0" : 12,
        padding: isMobile ? "32px 24px 40px" : "40px 44px",
        width: isMobile ? "100%" : "100%",
        maxWidth: isMobile ? "none" : 400,
        textAlign: "center",
        boxShadow: "0 24px 64px rgba(0,0,0,.4)",
        animation: isMobile ? "slideUpSheet .28s ease" : "fadeIn .25s ease",
      }}>
        <style>{`
          @keyframes slideUpSheet {
            from { transform: translateY(100%); }
            to   { transform: translateY(0); }
          }
        `}</style>

        {/* Drag handle on mobile */}
        {isMobile && (
          <div style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(0,0,0,.15)", margin: "0 auto 24px" }} />
        )}

        {/* Icon */}
        <div style={{
          width: 56, height: 56, borderRadius: "50%",
          background: "rgba(41,121,255,.1)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 20px",
          fontSize: "1.6rem",
        }}>
          🔒
        </div>
        <h2 style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: "1.25rem", color: "#0a0a0f", marginBottom: 10,
        }}>
          Login Required
        </h2>
        <p style={{
          fontSize: ".875rem", color: "rgba(0,0,0,.55)",
          lineHeight: 1.7, marginBottom: 28,
          fontFamily: "'Space Grotesk', sans-serif",
        }}>
          You need to be logged in to access this feature.
          Please log in or create an account to continue.
        </p>
        {/* Login button */}
        <button
          onClick={onLogin}
          onMouseEnter={e => e.currentTarget.style.background = "#2979ff"}
          onMouseLeave={e => e.currentTarget.style.background = "#1a1a2e"}
          style={{
            width: "100%", padding: "13px",
            background: "#1a1a2e", color: "#fff",
            border: "none", borderRadius: 8,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: ".95rem", fontWeight: 700,
            cursor: "pointer", transition: "background .2s",
            marginBottom: 12,
          }}
        >
          Log in
        </button>
        {/* Cancel */}
        <button
          onClick={onClose}
          style={{
            width: "100%", padding: "12px",
            background: "transparent", color: "rgba(0,0,0,.45)",
            border: "1.5px solid rgba(0,0,0,.12)", borderRadius: 8,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: ".88rem", fontWeight: 600,
            cursor: "pointer", transition: "all .2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "#1a1a2e"; e.currentTarget.style.color = "#1a1a2e"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(0,0,0,.12)"; e.currentTarget.style.color = "rgba(0,0,0,.45)"; }}
        >
          Cancel
        </button>
      </div>
    </>
  );
};

export default LoginPromptModal;
