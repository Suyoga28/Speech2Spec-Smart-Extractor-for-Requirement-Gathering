// src/pages/InsightsPage.jsx
import { useState, useRef, useCallback, useEffect } from "react";
import Navbar from "../components/Navbar";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ALLOWED_EXTENSIONS = [".mp3", ".wav", ".txt", ".docx"];
const ALLOWED_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav", "audio/wave", "audio/x-wav",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const isFileAllowed = (file) => {
  const name = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext)) || ALLOWED_MIME_TYPES.includes(file.type);
};

// Parse "• Category: value\n• Category: value" into [{label, value}]
const parseInsights = (raw) => {
  if (!raw) return [];
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  const items = [];
  for (const line of lines) {
    const clean = line.replace(/^[•\-\*]\s*/, "");
    const colon = clean.indexOf(":");
    if (colon > 0) {
      items.push({ label: clean.slice(0, colon).trim(), value: clean.slice(colon + 1).trim() });
    } else if (clean) {
      items.push({ label: "Note", value: clean });
    }
  }
  return items;
};

/* ── Sidebar drawer ── */
const Sidebar = ({ onClose, setPage, sessions, activeSessionId, onSelectSession, loadingSessions }) => (
  <>
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,.4)" }} />
    <div style={{
      position: "fixed", top: 0, left: 0, bottom: 0, width: 260, zIndex: 201,
      background: "#1C3172", padding: "80px 30px 40px",
      display: "flex", flexDirection: "column", gap: 6,
      animation: "slideIn .3s ease", overflowY: "auto",
    }}>
      {[["Home","landing"],["About","about"]].map(([label, key]) => (
        <span key={label} onClick={() => { setPage(key); onClose(); }} style={{
          display: "block", padding: "10px 0",
          fontSize: ".95rem", fontWeight: 500,
          color: "#fff", textDecoration: "underline", cursor: "pointer",
        }}>{label}</span>
      ))}

      <span style={{ fontWeight: 700, fontSize: ".85rem", color: "rgba(255,255,255,.5)", marginTop: 12, textTransform: "uppercase", letterSpacing: ".08em" }}>
        Chat History
      </span>

      {loadingSessions && (
        <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.4)", paddingLeft: 8 }}>Loading…</span>
      )}
      {!loadingSessions && sessions.length === 0 && (
        <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.4)", paddingLeft: 8 }}>No chats yet.</span>
      )}
      {sessions.map((s) => {
        const isActive = activeSessionId === s.session_id;
        return (
          <span key={s.session_id} onClick={() => { onSelectSession(s); onClose(); }}
            style={{
              display: "block", padding: "9px 12px",
              fontSize: ".82rem", fontWeight: isActive ? 700 : 400,
              color: isActive ? "#00e5cc" : "rgba(255,255,255,.7)",
              cursor: "pointer",
              borderLeft: isActive ? "2px solid #00e5cc" : "2px solid transparent",
              borderRadius: 4, transition: "all .18s",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = "rgba(255,255,255,.7)"; }}
          >
            💬 {s.session_name}
          </span>
        );
      })}
    </div>
  </>
);

/* ── Main Page ── */
const InsightsPage = ({ setPage, user, handleLogout, uploadedFile, setUploadedFile, defaultSessionId }) => {
  const [sidebarOpen,   setSidebarOpen]   = useState(false);
  const [activeTab,     setActiveTab]     = useState("insights");
  const [msg,           setMsg]           = useState("");
  const [leftPct,       setLeftPct]       = useState(50);
  const [chat,          setChat]          = useState([]);
  const [uploadError,   setUploadError]   = useState("");
  const [isLoading,     setIsLoading]     = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [sessions,        setSessions]        = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeDocId,     setActiveDocId]     = useState(null);

  const [transcriptText, setTranscriptText] = useState("");
  const [insightsRaw,    setInsightsRaw]    = useState("");
  const [fileName,       setFileName]       = useState("");

  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const dragging     = useRef(false);
  const chatEndRef   = useRef(null);
  const pollRef      = useRef(null);

  const insightsData = parseInsights(insightsRaw);
  const isGenerating = insightsRaw.includes("Generating insights");

  // ── Poll for insights ──────────────────────────────────────────────────────
  const startPolling = (docId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      if (attempts > 40) { clearInterval(pollRef.current); return; }
      try {
        const res  = await fetch(`${API}/insights_status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ document_id: docId }),
        });
        const data = await res.json();
        if (res.ok && data.ready) {
          setInsightsRaw(data.insights);
          clearInterval(pollRef.current);
        }
      } catch (_) {}
    }, 3000);
  };

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  // ── Load sessions ──────────────────────────────────────────────────────────
  const fetchSessions = async (autoLoadId = null) => {
    if (!user?.email) return;
    setLoadingSessions(true);
    try {
      const res  = await fetch(`${API}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      if (res.ok) {
        setSessions(data);
        const targetId = autoLoadId || defaultSessionId;
        if (targetId) {
          const match = data.find(s => s.session_id === targetId) || data[0];
          if (match) handleSelectSession(match);
        } else if (data.length > 0 && !activeSessionId) {
          handleSelectSession(data[0]);
        }
      }
    } catch (_) {}
    finally { setLoadingSessions(false); }
  };

  useEffect(() => { fetchSessions(defaultSessionId); }, [user?.email]); // eslint-disable-line

  useEffect(() => {
    if (uploadedFile) { handleUploadFile(uploadedFile); if (setUploadedFile) setUploadedFile(null); }
  }, []); // intentional

  // ── Select session ─────────────────────────────────────────────────────────
  const handleSelectSession = async (session) => {
    setActiveSessionId(session.session_id);
    setTranscriptText(""); setInsightsRaw(""); setFileName(""); setActiveDocId(null); setChat([]);
    try {
      const res  = await fetch(`${API}/session_documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, session_id: session.session_id }),
      });
      const data = await res.json();
      if (res.ok && data.length > 0) {
        const doc = data[0];
        setActiveDocId(doc.document_id);
        setTranscriptText(doc.transcript || "");
        setInsightsRaw(doc.insights || "");
        setFileName(doc.filename || "");
        if (doc.insights?.includes("Generating insights")) startPolling(doc.document_id);
        loadChatHistory(doc.document_id);
      }
    } catch (_) {}
  };

  // ── Load chat history ──────────────────────────────────────────────────────
  const loadChatHistory = async (docId) => {
    try {
      const res  = await fetch(`${API}/chat_history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_id: docId }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        const messages = [];
        data.forEach(row => {
          messages.push({ type: "user", text: row.question });
          messages.push({ type: "bot",  text: row.answer });
        });
        setChat(messages);
      }
    } catch (_) {}
  };

  // ── Send question ──────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!msg.trim()) return;
    if (!activeDocId) {
      setChat(prev => [...prev, { type: "bot", text: "Please upload a file first." }]);
      return;
    }
    const userMsg = { type: "user", text: msg };
    setChat(prev => [...prev, userMsg]);
    setMsg("");
    setIsChatLoading(true);
    try {
      const res  = await fetch(`${API}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email, document_id: activeDocId, question: msg }),
      });
      const data = await res.json();
      setChat(prev => [...prev, {
        type: "bot",
        text: res.ok ? (data.answer || "No answer returned.") : (data.error || "Error from server."),
      }]);
    } catch {
      setChat(prev => [...prev, { type: "bot", text: "Error connecting to backend." }]);
    } finally { setIsChatLoading(false); }
  };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  // ── Upload ─────────────────────────────────────────────────────────────────
  const handleUploadFile = async (file) => {
    if (!isFileAllowed(file)) {
      setUploadError(`"${file.name}" is not supported. Allowed: .txt .docx .mp3 .wav`);
      return;
    }
    setUploadError("");
    setIsLoading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("email", user?.email || "");
    if (activeSessionId) formData.append("session_id", activeSessionId);

    try {
      const res  = await fetch(`${API}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        setActiveDocId(data.document_id);
        setTranscriptText(data.transcript || "");
        setInsightsRaw(data.insights || "");
        setFileName(data.filename || file.name);
        setActiveSessionId(data.session_id);
        setChat([]);
        if (!data.insights || data.insights.includes("Generating insights")) {
          startPolling(data.document_id);
        }
        await fetchSessions(data.session_id);
      } else {
        setUploadError(data.error || "Upload failed.");
      }
    } catch {
      setUploadError("Network error. Please try again.");
    } finally { setIsLoading(false); }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) handleUploadFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Download ───────────────────────────────────────────────────────────────
  const handleDownload = () => {
    const content = insightsData.map(i => `${i.label}:\n${i.value}`).join("\n\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = `${fileName || "insights"}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  // ── Drag logic ─────────────────────────────────────────────────────────────
  const onMouseDown = (e) => {
    e.preventDefault(); dragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };
  const onMouseMove = useCallback((e) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setLeftPct(Math.min(80, Math.max(20, ((e.clientX - rect.left) / rect.width) * 100)));
  }, []);
  const onMouseUp = useCallback(() => {
    dragging.current = false;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  }, []);
  const onTouchMove = useCallback((e) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setLeftPct(Math.min(80, Math.max(20, ((e.touches[0].clientX - rect.left) / rect.width) * 100)));
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup",   onMouseUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend",  onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup",   onMouseUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend",  onMouseUp);
    };
  }, [onMouseMove, onMouseUp, onTouchMove]);

  return (
    <div style={{ minHeight: "100vh", background: "#050508", display: "flex", flexDirection: "column" }}>
      {sidebarOpen && (
        <Sidebar
          onClose={() => setSidebarOpen(false)}
          setPage={setPage}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          loadingSessions={loadingSessions}
        />
      )}

      <Navbar setPage={setPage} user={user} handleLogout={handleLogout}
        showHamburger onHamburger={() => setSidebarOpen(true)} />

      {/* ── Tab bar ── */}
      <div style={{ display: "flex", paddingTop: 70, background: "#050508", alignItems: "center" }}>
        <div style={{ width: `${leftPct}%`, padding: "16px 24px", flexShrink: 0, display: "flex", alignItems: "center" }}>
          <button onClick={() => setActiveTab("insights")} style={{
            fontFamily: "'Syne', sans-serif", fontSize: "1rem", fontWeight: 700,
            color: activeTab === "insights" ? "#fff" : "rgba(255,255,255,.45)",
            background: "none", border: "none",
            borderBottom: activeTab === "insights" ? "2px solid #00e5cc" : "2px solid transparent",
            paddingBottom: 4, cursor: "pointer", transition: "all .2s",
          }}>Insights</button>
        </div>
        <div style={{ flex: 1, padding: "16px 24px", display: "flex", alignItems: "center" }}>
          <button onClick={() => setActiveTab("qna")} style={{
            fontFamily: "'Syne', sans-serif", fontSize: "1rem", fontWeight: 700,
            color: activeTab === "qna" ? "#fff" : "rgba(255,255,255,.45)",
            background: "none", border: "none",
            borderBottom: activeTab === "qna" ? "2px solid #00e5cc" : "2px solid transparent",
            paddingBottom: 4, cursor: "pointer", transition: "all .2s",
          }}>QnA</button>
        </div>
      </div>

      {/* ── Split panels ── */}
      <div ref={containerRef} style={{
        display: "flex", flex: 1,
        padding: "0 16px 16px",
        minHeight: "calc(100vh - 130px)",
        position: "relative",
      }}>

        {/* ── LEFT PANEL ── */}
        <div style={{
          width: `${leftPct}%`,
          background: "#FFF7E3",
          borderRadius: "12px 0 0 12px",
          display: "flex", flexDirection: "column",
          padding: "24px", minHeight: 500,
          flexShrink: 0, gap: 20, overflowY: "auto",
        }}>

          {/* TRANSCRIPT BOX */}
          <div style={{ display: "flex", flexDirection: "column", flex: "0 0 auto" }}>
            <div style={{
              background: "#1C3172", borderRadius: "10px 10px 0 0",
              padding: "10px 16px", display: "flex", alignItems: "center", gap: 8,
            }}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none"
                stroke="#00e5cc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span style={{
                fontFamily: "'Syne', sans-serif", fontSize: ".82rem", fontWeight: 700,
                color: "#fff", letterSpacing: ".06em", textTransform: "uppercase",
              }}>
                Transcript {fileName ? `— ${fileName}` : ""}
              </span>
            </div>
            <div style={{
              background: "#fffdf5",
              border: "1px solid rgba(28,49,114,.15)", borderTop: "none",
              borderRadius: "0 0 10px 10px",
              padding: "16px", overflowY: "auto", maxHeight: 260,
            }}>
              {transcriptText ? transcriptText.split("\n").map((line, i) => (
                <p key={i} style={{
                  margin: "0 0 8px",
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: ".82rem", color: "#2c2c3e",
                  lineHeight: 1.7, whiteSpace: "pre-wrap",
                }}>{line}</p>
              )) : (
                <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", color: "rgba(0,0,0,.3)" }}>
                  {isLoading ? "Processing file…" : "Upload a file to see the transcript."}
                </p>
              )}
            </div>
          </div>

          {/* INSIGHTS SECTION */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {isGenerating ? (
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                background: "rgba(28,49,114,.07)",
                border: "1px solid rgba(28,49,114,.15)",
                borderRadius: 8, padding: "12px 16px",
              }}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
                  stroke="#1C3172" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ animation: "spin 1.2s linear infinite", flexShrink: 0 }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", fontWeight: 600, color: "#1C3172" }}>
                  Generating insights…
                </span>
              </div>
            ) : insightsData.length > 0 ? insightsData.map((item, i) => (
              <div key={i} style={{
                background: "#fff", borderRadius: 10,
                padding: "14px 16px", borderLeft: "4px solid #1C3172",
                boxShadow: "0 1px 6px rgba(28,49,114,.08)",
              }}>
                <p style={{
                  margin: "0 0 4px",
                  fontFamily: "'Syne', sans-serif", fontSize: ".8rem",
                  fontWeight: 700, color: "#1C3172",
                  textTransform: "uppercase", letterSpacing: ".06em",
                }}>{item.label}</p>
                <p style={{
                  margin: 0,
                  fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem",
                  color: "#2c2c3e", lineHeight: 1.6,
                }}>{item.value}</p>
              </div>
            )) : !isLoading && (
              <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", color: "rgba(0,0,0,.3)", textAlign: "center" }}>
                Upload a file to see insights.
              </p>
            )}
          </div>

          {/* DOWNLOAD BUTTON */}
          {insightsData.length > 0 && !isGenerating && (
            <button onClick={handleDownload}
              onMouseEnter={e => { e.currentTarget.style.background = "#162a5e"; e.currentTarget.style.transform = "scale(1.02)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "#1C3172"; e.currentTarget.style.transform = "scale(1)"; }}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                width: "100%", padding: "11px 16px", borderRadius: 10,
                background: "#1C3172", color: "#fff", border: "none", cursor: "pointer",
                fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem", fontWeight: 600,
                transition: "background .2s, transform .15s",
                boxShadow: "0 2px 10px rgba(28,49,114,.3)",
              }}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none"
                stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>
              </svg>
              Download
            </button>
          )}

          {/* UPLOAD ANOTHER FILE */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <input ref={fileInputRef} type="file" accept=".mp3,.wav,.txt,.docx"
              style={{ display: "none" }} onChange={handleFileChange} />

            {isLoading && (
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                background: "rgba(28,49,114,.07)", border: "1px solid rgba(28,49,114,.15)",
                borderRadius: 8, padding: "10px 16px", width: "100%", boxSizing: "border-box",
              }}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
                  stroke="#1C3172" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ animation: "spin 1.2s linear infinite", flexShrink: 0 }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", fontWeight: 600, color: "#1C3172" }}>
                  Processing file…
                </span>
              </div>
            )}

            {uploadError && (
              <p style={{
                fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", fontWeight: 600,
                color: "#c0392b", background: "rgba(192,57,43,0.08)",
                border: "1px solid rgba(192,57,43,0.25)",
                borderRadius: 6, padding: "8px 14px", textAlign: "center", lineHeight: 1.5, maxWidth: 260,
              }}>⚠️ {uploadError}</p>
            )}

            <button onClick={() => fileInputRef.current?.click()}
              onMouseEnter={e => e.currentTarget.style.background = "#162a5e"}
              onMouseLeave={e => e.currentTarget.style.background = "#1C3172"}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 20px", borderRadius: 10,
                background: "#1C3172", color: "#fff",
                border: "none", cursor: "pointer",
                fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", fontWeight: 600,
                transition: "background .2s",
              }}>
              Upload another relevant file
              <span style={{
                width: 34, height: 34, borderRadius: 8, background: "rgba(255,255,255,.18)",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M4 20h16"/>
                </svg>
              </span>
            </button>
          </div>
        </div>

        {/* ── DRAG HANDLE ── */}
        <div onMouseDown={onMouseDown} onTouchStart={onMouseDown} style={{
          width: 10, flexShrink: 0, background: "#050508",
          cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative", zIndex: 10,
        }}>
          <div style={{ width: 4, height: 40, background: "rgba(255,255,255,.25)", borderRadius: 4, transition: "background .2s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#00e5cc"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,.25)"}
          />
        </div>

        {/* ── RIGHT PANEL (QnA) ── */}
        <div style={{
          flex: 1, background: "#1C3172",
          borderRadius: "0 12px 12px 0",
          display: "flex", flexDirection: "column", minHeight: 500,
        }}>
          <div style={{
            flex: 1, padding: "24px", overflowY: "auto",
            display: "flex", flexDirection: "column", gap: "10px",
          }}>
            {chat.length === 0 && (
              <p style={{
                color: "rgba(255,255,255,.3)", fontFamily: "'Space Grotesk', sans-serif",
                fontSize: "1.5rem", fontWeight: 700, textAlign: "center",
                marginTop: "auto", marginBottom: "auto",
              }}>
                Ask anything about your uploaded content...
              </p>
            )}
            {chat.map((c, i) => (
              <div key={i} style={{
                alignSelf: c.type === "user" ? "flex-end" : "flex-start",
                background: c.type === "user" ? "#2979ff" : "#ffffff",
                color: c.type === "user" ? "#fff" : "#000",
                padding: "10px 14px", borderRadius: "10px",
                maxWidth: "70%", fontFamily: "'Space Grotesk', sans-serif",
                fontSize: ".88rem", lineHeight: 1.6,
              }}>{c.text}</div>
            ))}
            {isChatLoading && (
              <div style={{
                alignSelf: "flex-start", background: "#ffffff",
                padding: "10px 14px", borderRadius: "10px",
                fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", color: "#888",
              }}>Thinking…</div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div style={{ padding: "16px 20px" }}>
            <div style={{
              display: "flex", alignItems: "center",
              background: "#f5edd6", borderRadius: 12, overflow: "hidden",
              border: "1px solid rgba(255,255,255,.15)",
            }}>
              <input
                value={msg}
                onChange={e => setMsg(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !isChatLoading && handleSend()}
                placeholder="Ask AI about this content, need more details or a different view?"
                style={{
                  flex: 1, padding: "14px 16px",
                  background: "transparent", border: "none", outline: "none",
                  fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem", color: "#1a1a2e",
                }}
              />
              <button onClick={handleSend} disabled={isChatLoading}
                onMouseEnter={e => e.currentTarget.style.background = "#1565c0"}
                onMouseLeave={e => e.currentTarget.style.background = "#2979ff"}
                style={{
                  width: 44, height: 44, margin: "4px",
                  borderRadius: 8, border: "none",
                  background: isChatLoading ? "#7aa7ff" : "#2979ff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: isChatLoading ? "not-allowed" : "pointer",
                  flexShrink: 0, transition: "background .2s",
                }}>
                <svg viewBox="0 0 24 24" fill="white" width="18" height="18">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn { from { transform: translateX(-100%) } to { transform: translateX(0) } }
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
};

export default InsightsPage;