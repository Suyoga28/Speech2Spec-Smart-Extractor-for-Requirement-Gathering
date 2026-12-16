// src/pages/UploadPage.jsx
import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import LoginPromptModal from "../components/LoginPromptModal";

const UploadPage = ({ setPage, user, handleLogout, requireAuth }) => {
  const [dragging,  setDragging]  = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg,  setErrorMsg]  = useState("");
  const [progress,  setProgress]  = useState(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user) setShowModal(true);
  }, []);

  // Fake progress bar while uploading
  useEffect(() => {
    if (!uploading) { setProgress(0); return; }
    const iv = setInterval(() => setProgress(p => Math.min(p + Math.random() * 12, 90)), 400);
    return () => clearInterval(iv);
  }, [uploading]);

  const handleUpload = async (file) => {
    if (!user?.email) { setShowModal(true); return; }
    setUploading(true);
    setErrorMsg("");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("email", user.email);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/upload`, {
        method: "POST", body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        setProgress(100);
        setTimeout(() => setPage("insights"), 400);
      } else {
        setErrorMsg(data.error || "Upload failed");
      }
    } catch (err) {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => { const f = e.target.files[0]; if (f) handleUpload(f); };
  const handleDrop = (e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleUpload(f); };

  const formats = [
    { ext: ".MP3", icon: "🎵", label: "Audio" },
    { ext: ".WAV", icon: "🎙️", label: "Audio" },
    { ext: ".TXT", icon: "📄", label: "Text" },
    { ext: ".DOCX", icon: "📝", label: "Document" },
    { ext: ".PDF", icon: "📋", label: "PDF" },
  ];

  const steps = [
    { icon: "⬆️", title: "Upload", desc: "Drop your file here" },
    { icon: "⚙️", title: "Process", desc: "AI analyzes content" },
    { icon: "✨", title: "Insights", desc: "Get requirements" },
  ];

  return (
    <section style={{
      minHeight: "100vh",
      background: "#FFF7E3",
      display: "flex", flexDirection: "column",
      alignItems: "center",
      padding: "110px 40px 80px",
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @keyframes float  { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes spin   { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        @keyframes pulse  { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        @keyframes shimmer{ from { background-position: -200% center } to { background-position: 200% center } }
        .fmt-chip:hover   { transform: translateY(-4px) !important; box-shadow: 0 8px 20px rgba(0,0,0,.1) !important; }
        .step-card:hover  { transform: translateY(-6px) !important; box-shadow: 0 12px 32px rgba(28,49,114,.12) !important; }
        .upload-btn:hover { background: #1C3172 !important; color: #fff !important; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(28,49,114,.25) !important; }
      `}</style>

      {/* Decorative blobs */}
      <div style={{ position: "absolute", top: -80, right: -80, width: 320, height: 320, borderRadius: "50%", background: "rgba(0,229,204,.08)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: 60, left: -60, width: 240, height: 240, borderRadius: "50%", background: "rgba(28,49,114,.06)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: "40%", right: "5%", width: 120, height: 120, borderRadius: "50%", background: "rgba(0,229,204,.05)", pointerEvents: "none" }} />

      <Navbar setPage={setPage} user={user} handleLogout={handleLogout} />

      <input ref={fileInputRef} type="file" accept=".mp3,.wav,.txt,.docx,.pdf" style={{ display: "none" }} onChange={handleFileChange} />

      {showModal && (
        <LoginPromptModal
          onLogin={() => { setShowModal(false); requireAuth("upload"); }}
          onClose={() => { setShowModal(false); setPage("landing"); }}
        />
      )}

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 48, position: "relative", zIndex: 1 }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(28,49,114,.08)", border: "1px solid rgba(28,49,114,.15)",
          borderRadius: 50, padding: "6px 18px", marginBottom: 20,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#00e5cc", display: "inline-block", animation: "pulse 2s ease infinite" }} />
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".78rem", fontWeight: 600, color: "#1C3172", letterSpacing: ".08em", textTransform: "uppercase" }}>
            AI-Powered Analysis
          </span>
        </div>

        <h1 style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: "clamp(2.2rem, 4vw, 3.2rem)",
          fontWeight: 800, color: "#0a0a0f",
          lineHeight: 1.2, marginBottom: 16, maxWidth: 700,
        }}>
          Turn Audio & Text Into{" "}
          <span style={{
            background: "linear-gradient(135deg, #1C3172, #00e5cc)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            Actionable Requirements
          </span>
        </h1>
        <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1rem", color: "rgba(0,0,0,.5)", maxWidth: 500, margin: "0 auto", lineHeight: 1.7 }}>
          Upload your file and let our AI extract insights, structure requirements, and answer your questions.
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        style={{
          width: "100%", maxWidth: 680,
          borderRadius: 24,
          padding: "52px 40px 44px",
          display: "flex", flexDirection: "column",
          alignItems: "center", gap: 20,
          cursor: uploading ? "default" : "pointer",
          transition: "all .3s",
          position: "relative", zIndex: 1,
          background: dragging
            ? "rgba(0,229,204,.06)"
            : "rgba(255,255,255,.85)",
          border: dragging
            ? "2.5px dashed #00e5cc"
            : "2px dashed rgba(28,49,114,.2)",
          boxShadow: dragging
            ? "0 0 0 6px rgba(0,229,204,.08), 0 20px 60px rgba(0,0,0,.08)"
            : "0 8px 40px rgba(0,0,0,.07)",
          backdropFilter: "blur(8px)",
        }}
      >
        {/* Floating icon */}
        <div style={{
          width: 88, height: 88, borderRadius: 22,
          background: uploading ? "rgba(0,229,204,.1)" : "rgba(28,49,114,.07)",
          border: `2px solid ${uploading ? "rgba(0,229,204,.3)" : "rgba(28,49,114,.12)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "2.4rem",
          animation: uploading ? "spin 2s linear infinite" : dragging ? "none" : "float 3s ease infinite",
          transition: "all .3s",
        }}>
          {uploading ? "⚙️" : dragging ? "📂" : "📁"}
        </div>

        {uploading ? (
          <div style={{ width: "100%", textAlign: "center" }}>
            <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.05rem", fontWeight: 700, color: "#1C3172", marginBottom: 16 }}>
              Processing your file…
            </p>
            {/* Progress bar */}
            <div style={{ width: "100%", height: 6, background: "rgba(28,49,114,.1)", borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
              <div style={{
                height: "100%", borderRadius: 99,
                background: "linear-gradient(90deg, #1C3172, #00e5cc)",
                width: `${progress}%`,
                transition: "width .4s ease",
              }} />
            </div>
            <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".78rem", color: "rgba(0,0,0,.4)" }}>
              {progress < 30 ? "Reading file…" : progress < 60 ? "Transcribing…" : progress < 85 ? "Generating insights…" : "Almost done…"}
            </p>
          </div>
        ) : errorMsg ? (
          <div style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1rem", fontWeight: 600, color: "#e53e3e", marginBottom: 8 }}>
              ❌ {errorMsg}
            </p>
            <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", color: "rgba(0,0,0,.4)" }}>Click to try again</p>
          </div>
        ) : (
          <>
            <div style={{ textAlign: "center" }}>
              <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "1.2rem", fontWeight: 800, color: "#0a0a0f", marginBottom: 8 }}>
                {dragging ? "Release to upload" : "Drag & drop your file here"}
              </p>
              <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", color: "rgba(0,0,0,.45)" }}>
                or click to browse from your device
              </p>
            </div>

            <button
              onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
              className="upload-btn"
              style={{
                padding: "13px 40px", borderRadius: 10,
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: ".95rem", fontWeight: 700,
                background: "#fff", color: "#1C3172",
                border: "2px solid rgba(28,49,114,.2)",
                cursor: "pointer", transition: "all .25s",
                boxShadow: "0 4px 12px rgba(0,0,0,.06)",
              }}
            >
              Select File
            </button>
          </>
        )}
      </div>

      {/* Supported formats */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 24, position: "relative", zIndex: 1 }}>
        {formats.map(f => (
          <div
            key={f.ext}
            className="fmt-chip"
            style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "7px 14px", borderRadius: 50,
              background: "rgba(255,255,255,.8)",
              border: "1px solid rgba(28,49,114,.12)",
              boxShadow: "0 2px 8px rgba(0,0,0,.05)",
              transition: "all .2s", cursor: "default",
            }}
          >
            <span style={{ fontSize: ".9rem" }}>{f.icon}</span>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".75rem", fontWeight: 700, color: "#1C3172" }}>{f.ext}</span>
          </div>
        ))}
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "7px 14px", borderRadius: 50,
          background: "rgba(255,255,255,.8)",
          border: "1px solid rgba(28,49,114,.12)",
        }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".75rem", color: "rgba(0,0,0,.4)" }}>Max 100 MB</span>
        </div>
      </div>

      {/* How it works steps */}
      <div style={{ marginTop: 64, width: "100%", maxWidth: 720, position: "relative", zIndex: 1 }}>
        <p style={{
          fontFamily: "'Space Grotesk', sans-serif", fontSize: ".75rem", fontWeight: 600,
          letterSpacing: ".12em", textTransform: "uppercase",
          color: "rgba(0,0,0,.35)", textAlign: "center", marginBottom: 28,
        }}>How it works</p>

        <div style={{ display: "flex", gap: 16, alignItems: "stretch" }}>
          {steps.map((step, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", flex: 1, gap: 12 }}>
              <div
                className="step-card"
                style={{
                  flex: 1, background: "rgba(255,255,255,.85)",
                  border: "1px solid rgba(28,49,114,.1)",
                  borderRadius: 16, padding: "22px 20px",
                  textAlign: "center",
                  boxShadow: "0 4px 16px rgba(0,0,0,.05)",
                  transition: "all .25s",
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: "rgba(28,49,114,.07)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.3rem", margin: "0 auto 12px",
                }}>{step.icon}</div>
                <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: ".88rem", color: "#1C3172", marginBottom: 4 }}>{step.title}</p>
                <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".75rem", color: "rgba(0,0,0,.45)" }}>{step.desc}</p>
              </div>
              {i < steps.length - 1 && (
                <div style={{ color: "rgba(28,49,114,.25)", fontSize: "1.2rem", flexShrink: 0 }}>→</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default UploadPage;