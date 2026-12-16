// src/pages/DemoPage.jsx
// ─────────────────────────────────────────────────────────────────────────────
// Demo page — black background, centered landscape video with white border
// and 10% border-radius on corners.
//
// TO USE YOUR VIDEO:
//   Replace the `src` in the <source> tag below with your actual file path.
//   Example: src="/videos/demo.mp4"
//   Put your video in the /public folder of your Vite project so it's served
//   directly. Then the path is just "/your-video-filename.mp4"
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef } from "react";
import Navbar from "../components/Navbar";

const DemoPage = ({ setPage, user, handleLogout }) => {
  const videoRef = useRef(null);

  // Try to autoplay muted when page loads
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay blocked by browser — user will click play manually
      });
    }
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#000",
      display: "flex",
      flexDirection: "column",
    }}>

      <Navbar
        setPage={setPage}
        user={user}
        handleLogout={handleLogout}
        activeLink="demo"
      />

      {/* ── Main content — vertically and horizontally centered ── */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "100px 40px 60px", // 100px top so content clears the fixed navbar
        gap: 24,
      }}>

        {/* Label above video */}
        <p style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: ".78rem",
          fontWeight: 600,
          letterSpacing: ".18em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,.35)",
          margin: 0,
        }}>
          Product Demo
        </p>

        {/* ── Video container ── */}
        <div style={{
          width: "100%",
          maxWidth: 900,           // max width — looks good on all screens
          position: "relative",
        }}>
          <video
            ref={videoRef}
            controls
            muted
            loop
            playsInline
            style={{
              width: "100%",
              display: "block",           // removes the small gap below video
              borderRadius: "2%",        // 10% rounded corners as requested
              border: "1.5px solid rgba(255,255,255,.85)",  // thin white border
              background: "#111",         // fallback bg while video loads
              boxShadow: "0 0 60px rgba(255,255,255,.04)",  // very subtle glow
            }}
          >
            {/*
              ── REPLACE THIS PATH WITH YOUR VIDEO ──
              Put your video file in the /public folder of your Vite project.
              Example: if your file is public/demo.mp4, use src="/demo.mp4"
            */}
            <source src="/demo.mp4" type="video/mp4" />

            {/* Fallback for unsupported browsers */}
            Your browser does not support the video tag.
          </video>
        </div>

        {/* Caption below video */}
        <p style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: ".82rem",
          color: "rgba(255,255,255,.25)",
          margin: 0,
          textAlign: "center",
        }}>
          Speech2Spec — Upload audio, get instant structured insights
        </p>

      </div>
    </div>
  );
};

export default DemoPage;