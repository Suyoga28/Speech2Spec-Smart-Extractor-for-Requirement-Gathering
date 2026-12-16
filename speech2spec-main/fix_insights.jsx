// src/pages/InsightsPage.jsx
//
// Session / chat model:
//   - Sidebar: one entry per SESSION, named after the FIRST file uploaded in that session
//   - Left panel: all files in the session shown as stacked cards
//   - Clicking a file card makes it ACTIVE → Q&A panel switches to that file's history
//   - Each file has its own INDEPENDENT Q&A history (chatHistories keyed by documentId)
//   - "Upload another relevant file" always adds to the current session
//   - Switching sessions (sidebar) loads that session's docs; active doc = first doc
//   - Edit/Save wired to POST /update_transcript → re-indexes ChromaDB + regenerates insights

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

// ── Session Item with rename + delete ─────────────────────────────────────────
const SessionItem = ({ session, isActive, onSelect, onDelete, onRename }) => {
  const [hovered,  setHovered]  = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameVal,  setNameVal]  = useState(session.session_name);
  const docCount = session.documents?.length || 0;

  const submitRename = () => {
    const trimmed = nameVal.trim();
    if (trimmed && trimmed !== session.session_name) onRename(trimmed);
    setRenaming(false);
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "center", borderRadius: 6,
        borderLeft: isActive ? "3px solid #00e5cc" : "3px solid transparent",
        background: isActive ? "rgba(0,229,204,.1)" : hovered ? "rgba(255,255,255,.06)" : "transparent",
        padding: "4px 8px", gap: 6, minHeight: 40, transition: "all .15s",
      }}
    >
      {renaming ? (
        <input
          autoFocus
          value={nameVal}
          onChange={e => setNameVal(e.target.value)}
          onBlur={submitRename}
          onKeyDown={e => { if (e.key === "Enter") submitRename(); if (e.key === "Escape") { setNameVal(session.session_name); setRenaming(false); }}}
          onClick={e => e.stopPropagation()}
          style={{
            flex: 1, background: "rgba(255,255,255,.12)", border: "1.5px solid #00e5cc",
            borderRadius: 5, padding: "6px 8px", color: "#fff", outline: "none",
            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem",
          }}
        />
      ) : (
        <span
          onClick={onSelect}
          style={{
            flex: 1, fontSize: ".82rem", fontWeight: isActive ? 700 : 400,
            color: isActive ? "#00e5cc" : "rgba(255,255,255,.8)",
            cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            padding: "4px 0",
          }}
        >
          💬 {session.session_name}
          {docCount > 1 && <span style={{ marginLeft: 5, fontSize: ".68rem", opacity: .5 }}>{docCount} files</span>}
        </span>
      )}
      {/* Rename button */}
      {(hovered || renaming) && !renaming && (
        <button
          onClick={e => { e.stopPropagation(); setRenaming(true); }}
          title="Rename session"
          style={{
            flexShrink: 0, width: 28, height: 28, borderRadius: 6,
            background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)",
            color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
      )}
      {/* Delete button */}
      {hovered && !renaming && (
        <button
          onClick={e => { e.stopPropagation(); if (window.confirm(`Delete "${session.session_name}"?`)) onDelete(); }}
          title="Delete session"
          style={{
            flexShrink: 0, width: 28, height: 28, borderRadius: 6,
            background: "rgba(220,50,50,.2)", border: "1px solid rgba(220,50,50,.4)",
            color: "#ff8080", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4h6v2"/>
          </svg>
        </button>
      )}
    </div>
  );
};

// ── Sidebar ────────────────────────────────────────────────────────────────────
const Sidebar = ({ onClose, setPage, sessions, activeSessionId, onSelectSession, loadingSessions, onNewChat, onDeleteSession, onRenameSession }) => (
  <>
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,.4)" }} />
    <div style={{
      position: "fixed", top: 0, left: 0, bottom: 0, width: 280, zIndex: 201,
      background: "#1C3172", padding: "80px 16px 40px",
      display: "flex", flexDirection: "column", gap: 4,
      animation: "slideIn .3s ease", overflowY: "auto",
    }}>
      {[["Home", "landing"], ["About", "about"]].map(([label, key]) => (
        <span key={label} onClick={() => { setPage(key); onClose(); }} style={{
          display: "block", padding: "10px 8px",
          fontSize: ".95rem", fontWeight: 500,
          color: "#fff", textDecoration: "underline", cursor: "pointer",
        }}>{label}</span>
      ))}

      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginTop: 20, marginBottom: 8, paddingTop: 16,
        borderTop: "1px solid rgba(255,255,255,.12)",
      }}>
        <span style={{ fontWeight: 700, fontSize: ".85rem", color: "rgba(255,255,255,.5)", letterSpacing: ".08em", textTransform: "uppercase" }}>
          Chat History
        </span>
        <button
          onClick={() => { onNewChat(); onClose(); }}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "5px 12px", borderRadius: 6,
            background: "rgba(0,229,204,.2)", border: "1.5px solid rgba(0,229,204,.5)",
            color: "#00e5cc", cursor: "pointer",
            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".75rem", fontWeight: 700,
          }}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Chat
        </button>
      </div>

      {loadingSessions && (
        <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.4)", padding: "8px" }}>Loading…</span>
      )}
      {!loadingSessions && sessions.length === 0 && (
        <span style={{ fontSize: ".8rem", color: "rgba(255,255,255,.4)", padding: "8px" }}>No chats yet. Upload a file to start.</span>
      )}
      {sessions.map((session) => (
        <SessionItem
          key={session.session_id}
          session={session}
          isActive={activeSessionId === session.session_id}
          onSelect={() => { onSelectSession(session); onClose(); }}
          onDelete={() => onDeleteSession(session.session_id)}
          onRename={(newName) => onRenameSession(session.session_id, newName)}
        />
      ))}
    </div>
  </>
);

// ── Share Modal ────────────────────────────────────────────────────────────────
const ShareModal = ({ upload, onClose }) => {
  const [linkCopied, setLinkCopied] = useState(false);

  const shareText = encodeURIComponent(`Insights for ${upload.fileName}:\n\n${upload.insights.slice(0, 200)}…`);
  const shareUrl  = encodeURIComponent(window.location.href);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  const platforms = [
    {
      label: "Copy link", color: "#1C3172",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
        </svg>
      ),
      onClick: handleCopyLink, flash: linkCopied,
    },
    {
      label: "X / Twitter", color: "#000",
      icon: (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="#fff">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      ),
      onClick: () => window.open(`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`, "_blank"),
    },
    {
      label: "LinkedIn", color: "#0A66C2",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="#fff">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
          <rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>
        </svg>
      ),
      onClick: () => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`, "_blank"),
    },
    {
      label: "WhatsApp", color: "#25D366",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="#fff">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
          <path d="M12.004 2C6.477 2 2 6.477 2 12.004c0 1.765.463 3.424 1.268 4.864L2 22l5.276-1.38A9.944 9.944 0 0 0 12.004 22C17.527 22 22 17.523 22 12.004 22 6.477 17.527 2 12.004 2zm0 18.157a8.15 8.15 0 0 1-4.158-1.138l-.298-.177-3.13.82.834-3.048-.194-.313A8.16 8.16 0 0 1 3.843 12c0-4.504 3.663-8.157 8.161-8.157 4.497 0 8.157 3.653 8.157 8.157 0 4.497-3.66 8.157-8.157 8.157z"/>
        </svg>
      ),
      onClick: () => window.open(`https://api.whatsapp.com/send?text=${shareText}%20${shareUrl}`, "_blank"),
    },
  ];

  return (
    <>
      <div onClick={onClose} style={{
        position: "fixed", inset: 0, zIndex: 900,
        background: "rgba(5,5,8,.65)", backdropFilter: "blur(6px)",
        animation: "fadeIn .18s ease",
      }} />
      <div style={{
        position: "fixed", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)", zIndex: 901,
        width: 360, background: "#0d1b4b", borderRadius: 20,
        padding: "32px 28px 28px",
        boxShadow: "0 24px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(0,229,204,.12)",
        animation: "popIn .22s cubic-bezier(.34,1.56,.64,1)",
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
          <div>
            <p style={{ margin: 0, fontFamily: "'Syne', sans-serif", fontSize: "1.2rem", fontWeight: 800, color: "#fff" }}>Share Insights</p>
            <p style={{ margin: "4px 0 0", fontFamily: "'Space Grotesk', sans-serif", fontSize: ".78rem", color: "rgba(255,255,255,.45)", maxWidth: 260, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {upload.fileName}
            </p>
          </div>
          <button onClick={onClose} style={{
            width: 30, height: 30, borderRadius: "50%",
            background: "rgba(255,255,255,.08)", border: "none",
            color: "rgba(255,255,255,.6)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1rem", lineHeight: 1, flexShrink: 0,
          }}>✕</button>
        </div>
        <div style={{ height: 1, background: "rgba(0,229,204,.15)", margin: "18px 0" }} />
        <div style={{ display: "flex", justifyContent: "space-around", gap: 8 }}>
          {platforms.map(({ label, color, icon, onClick, flash }) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <button onClick={onClick} title={label} style={{
                width: 56, height: 56, borderRadius: 16,
                background: flash ? "#00b89c" : color, border: "none", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: `0 4px 16px ${color}55`, transition: "transform .15s",
              }}>
                {flash ? (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : icon}
              </button>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".68rem", fontWeight: 500, color: flash ? "#00e5cc" : "rgba(255,255,255,.5)" }}>
                {flash ? "Copied!" : label}
              </span>
            </div>
          ))}
        </div>
        <div style={{
          marginTop: 22, display: "flex", alignItems: "center", gap: 8,
          background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)",
          borderRadius: 10, padding: "9px 12px",
        }}>
          <span style={{ flex: 1, fontFamily: "'Space Grotesk', sans-serif", fontSize: ".72rem", color: "rgba(255,255,255,.35)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {window.location.href}
          </span>
          <button onClick={handleCopyLink} style={{
            padding: "4px 10px", borderRadius: 6, border: "1px solid rgba(0,229,204,.3)",
            background: linkCopied ? "rgba(0,229,204,.15)" : "transparent",
            color: linkCopied ? "#00e5cc" : "rgba(255,255,255,.5)",
            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".68rem", fontWeight: 600, cursor: "pointer",
          }}>
            {linkCopied ? "✓ Copied" : "Copy"}
          </button>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes popIn  { from { opacity: 0; transform: translate(-50%,-50%) scale(.88) } to { opacity: 1; transform: translate(-50%,-50%) scale(1) } }
      `}</style>
    </>
  );
};

// ── Icon Button ────────────────────────────────────────────────────────────────
const IconBtn = ({ onClick, title, children, style = {} }) => (
  <button
    onClick={onClick} title={title}
    style={{
      display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
      padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(28,49,114,.2)",
      background: "#fff", color: "#1C3172", cursor: "pointer",
      fontFamily: "'Space Grotesk', sans-serif", fontSize: ".74rem", fontWeight: 600,
      transition: "background .15s, border-color .15s, transform .1s", ...style,
    }}
    onMouseEnter={e => { e.currentTarget.style.background = "#e8f0fe"; e.currentTarget.style.borderColor = "#1C3172"; e.currentTarget.style.transform = "scale(1.04)"; }}
    onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "rgba(28,49,114,.2)"; e.currentTarget.style.transform = "scale(1)"; }}
  >
    {children}
  </button>
);

// ── Main page ──────────────────────────────────────────────────────────────────
const InsightsPage = ({ setPage, user, handleLogout, uploadedFile, setUploadedFile, defaultSessionId }) => {
  const [sidebarOpen,    setSidebarOpen]    = useState(false);
  const [activeTab,      setActiveTab]      = useState("insights");
  const [msg,            setMsg]            = useState("");
  const [leftPct,        setLeftPct]        = useState(50);
  const [uploadError,    setUploadError]    = useState("");
  const [isLoading,      setIsLoading]      = useState(false);
  const [isChatLoading,  setIsChatLoading]  = useState(false);

  // Sessions list (sidebar)
  const [sessions,          setSessions]          = useState([]);
  const [loadingSessions,   setLoadingSessions]   = useState(false);
  const [activeSessionId,   setActiveSessionId]   = useState(null);

  // uploads[] = documents loaded for the ACTIVE session
  // Shape: [{ documentId, fileName, transcript, insights }]
  const [uploads, setUploads] = useState([]);

  // activeDocId = which document card is highlighted / used for Q&A
  const [activeDocId, setActiveDocId] = useState(null);

  // chatHistories = { [documentId]: [{type, text}] }
  // Each FILE has its own independent Q&A history — keyed by documentId, not sessionId
  const [chatHistories, setChatHistories] = useState({});

  // Per-upload UI state
  const [transcriptHover,   setTranscriptHover]   = useState({});
  const [editingTranscript, setEditingTranscript] = useState({});
  const [editedText,        setEditedText]        = useState({});
  const [savingTranscript,  setSavingTranscript]  = useState({});
  const [insightsFeedback,  setInsightsFeedback]  = useState({});
  const [shareModal,        setShareModal]        = useState(null);
  const [copyFlash,         setCopyFlash]         = useState({});
  const [showTranslated,    setShowTranslated]    = useState({});  // per-doc toggle
  const [translating,       setTranslating]       = useState({});   // per-doc loading

  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const dragging     = useRef(false);
  const chatEndRef   = useRef(null);

  // Derived: active FILE's chat messages (keyed by documentId)
  const chat = activeDocId ? (chatHistories[activeDocId] || []) : [];

  const setChat = (updater) => {
    if (!activeDocId) return;
    setChatHistories(prev => ({
      ...prev,
      [activeDocId]: typeof updater === "function" ? updater(prev[activeDocId] || []) : updater,
    }));
  };

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const flashCopy = (key) => {
    setCopyFlash(prev => ({ ...prev, [key]: true }));
    setTimeout(() => setCopyFlash(prev => ({ ...prev, [key]: false })), 1500);
  };

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text).then(() => flashCopy(key)).catch(() => {});
  };

  // ── Poll for insights ─────────────────────────────────────────────────────────
  const pollInsights = (docId) => {
    let attempts = 0;
    const iv = setInterval(async () => {
      attempts++;
      if (attempts > 40) { clearInterval(iv); return; }
      try {
        const res  = await fetch(`${API}/insights_status`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ document_id: docId }),
        });
        const data = await res.json();
        if (res.ok && data.ready) {
          setUploads(prev => prev.map(u => u.documentId === docId ? { ...u, insights: data.insights } : u));
          clearInterval(iv);
        }
      } catch (_) {}
    }, 3000);
  };

  // ── Fetch sessions list ───────────────────────────────────────────────────────
  const fetchSessions = async (autoLoadSessionId = null) => {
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
        const targetId = autoLoadSessionId || defaultSessionId;
        if (targetId && data.length > 0) {
          const match = data.find(s => s.session_id === targetId) || data[0];
          if (match) handleSelectSession(match);
        } else if (!autoLoadSessionId && !activeSessionId && data.length > 0) {
          // Auto-load most recent session on first mount
          handleSelectSession(data[0]);
        }
      }
    } catch (_) {}
    finally { setLoadingSessions(false); }
  };

  useEffect(() => { fetchSessions(defaultSessionId); }, [user?.email]); // eslint-disable-line

  useEffect(() => {
    if (uploadedFile) {
      handleUploadFile(uploadedFile);
      if (setUploadedFile) setUploadedFile(null);
    }
  }, []); // intentional

  // ── Select session (sidebar click) ────────────────────────────────────────────
  // Loads all documents for the session into the left panel.
  // Sets activeDocId to the first doc, which also drives the Q&A panel.
  // Each doc's chat history is lazily loaded and cached by documentId.
  const handleSelectSession = async (session) => {
    const sid = session.session_id;
    setActiveSessionId(sid);
    setUploads([]);
    setActiveDocId(null);

    // Load all documents for this session
    let loaded = [];
    try {
      const res  = await fetch(`${API}/session_documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, session_id: sid }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data) && data.length > 0) {
        loaded = data.map(d => ({
          documentId:          d.document_id,
          fileName:            d.filename,
          transcript:          d.transcript || "",
          translatedTranscript: d.translated_transcript || "",
          detectedLanguage:    d.detected_language || "en",
          insights:            d.insights || "",
        }));
        setUploads(loaded);
        // Auto-activate the first document
        const firstDocId = loaded[0].documentId;
        setActiveDocId(firstDocId);
        // Load chat history for first doc
        loadDocChatHistory(firstDocId);
      }
    } catch (_) {}
  };

  // ── Load chat history for a single document ───────────────────────────────────
  // Called when a doc becomes active (sidebar switch or card click).
  // Skips the fetch if already cached.
  const loadDocChatHistory = async (docId) => {
    if (!docId) return;
    if (chatHistories[docId]) return; // already cached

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
          messages.push({ type: "bot",  text: row.answer   });
        });
        setChatHistories(prev => ({ ...prev, [docId]: messages }));
      } else {
        setChatHistories(prev => ({ ...prev, [docId]: [] }));
      }
    } catch (_) {
      setChatHistories(prev => ({ ...prev, [docId]: [] }));
    }
  };

  // ── Send question ─────────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!msg.trim()) return;
    if (!activeDocId) {
      setChat(prev => [...prev, { type: "bot", text: "Please upload a file or select a chat from the sidebar first." }]);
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

  // ── Upload ────────────────────────────────────────────────────────────────────
  // If activeSessionId exists → pass it so this file joins the current session.
  // If no active session → backend creates a new one.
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
    if (activeSessionId) {
      formData.append("session_id", activeSessionId);
    }
    try {
      const res  = await fetch(`${API}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        const newUpload = {
          fileName:            data.filename    || file.name,
          transcript:          data.transcript  || "",
          translatedTranscript: data.translated_transcript || "",
          detectedLanguage:    data.detected_language || "en",
          insights:            data.insights    || "",
          documentId:          data.document_id,
        };

        const returnedSessionId = data.session_id;

        if (activeSessionId && returnedSessionId === activeSessionId) {
          // Same session — append document to current uploads
          setUploads(prev => [...prev, newUpload]);
          setActiveDocId(data.document_id);
          // Seed empty chat for this new doc
          setChatHistories(prev => ({ ...prev, [data.document_id]: [] }));
        } else {
          // New session was created (first upload)
          setActiveSessionId(returnedSessionId);
          setUploads([newUpload]);
          setActiveDocId(data.document_id);
          setChatHistories(prev => ({ ...prev, [data.document_id]: [] }));
        }

        // Poll for insights if not ready
        if (!data.insights || data.insights.includes("Generating insights")) {
          pollInsights(data.document_id);
        }
        // Refresh sidebar sessions list
        await fetchSessions(null);
      } else {
        setUploadError(data.error || "Upload failed");
      }
    } catch (err) {
      setUploadError("Network error: " + err.message);
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) handleUploadFile(file);
  };

  // ── Save edited transcript → regenerate insights ──────────────────────────────
  const handleSaveTranscript = async (docKey) => {
    const newTranscript = editedText[docKey];
    if (newTranscript === undefined) {
      // Nothing changed — just exit edit mode
      setEditingTranscript(prev => ({ ...prev, [docKey]: false }));
      return;
    }

    setSavingTranscript(prev => ({ ...prev, [docKey]: true }));
    try {
      const res  = await fetch(`${API}/update_transcript`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email:       user?.email,
          document_id: docKey,
          transcript:  newTranscript,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        // Update local uploads: new transcript + placeholder insights
        setUploads(prev => prev.map(u =>
          u.documentId === docKey
            ? { ...u, transcript: newTranscript, insights: data.insights || u.insights }
            : u
        ));
        setEditingTranscript(prev => ({ ...prev, [docKey]: false }));
        setEditedText(prev => { const n = { ...prev }; delete n[docKey]; return n; });
        // Poll until new insights are ready
        pollInsights(docKey);
      } else {
        alert(data.error || "Failed to save transcript. Please try again.");
      }
    } catch (err) {
      alert("Network error: " + err.message);
    } finally {
      setSavingTranscript(prev => ({ ...prev, [docKey]: false }));
    }
  };

  // ── Download insights ─────────────────────────────────────────────────────────
  const handleDownloadInsights = (upload) => {
    const content = `FILE: ${upload.fileName}\n\nINSIGHTS SUMMARY\n\n${upload.insights}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = `insights-${upload.fileName}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  const handleShareInsights = (upload) => setShareModal(upload);

  // ── Auto-scroll chat ──────────────────────────────────────────────────────────
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  // ── Drag handle ───────────────────────────────────────────────────────────────
  const onMouseDown = (e) => {
    e.preventDefault();
    dragging.current = true;
    document.body.style.cursor     = "col-resize";
    document.body.style.userSelect = "none";
  };
  const onMouseMove = useCallback((e) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setLeftPct(Math.min(80, Math.max(20, ((e.clientX - rect.left) / rect.width) * 100)));
  }, []);
  const onMouseUp = useCallback(() => {
    dragging.current = false;
    document.body.style.cursor     = "";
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

  // ── Format insights ───────────────────────────────────────────────────────────
  const formatInsights = (text) => {
    if (!text) return null;
    return text.split("\n").map((line, i) => {
      const t = line.trim();
      if (!t) return <div key={i} style={{ height: 8 }} />;
      if (t.startsWith("•"))
        return <div key={i} style={{ marginLeft: 20, marginBottom: 8 }}>{t}</div>;
      if (t === t.toUpperCase() && t.endsWith(":"))
        return <div key={i} style={{ fontWeight: "bold", marginTop: 12, marginBottom: 8, color: "#1C3172" }}>{t}</div>;
      return <div key={i} style={{ marginBottom: 8 }}>{t}</div>;
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div style={{ height: "100vh", overflow: "hidden", background: "#050508", display: "flex", flexDirection: "column" }}>
      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>

      {sidebarOpen && (
        <Sidebar
          onClose={() => setSidebarOpen(false)}
          setPage={setPage}
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          loadingSessions={loadingSessions}
          onNewChat={handleNewChat}
          onDeleteSession={handleDeleteSession}
          onRenameSession={handleRenameSession}
        />
      )}

      {shareModal && (
        <ShareModal upload={shareModal} onClose={() => setShareModal(null)} />
      )}

      <Navbar
        setPage={setPage}
        user={user}
        handleLogout={handleLogout}
        showHamburger
        onHamburger={() => setSidebarOpen(true)}
      />

      {/* Tab bar */}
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

      {/* Main split panel */}
      <div ref={containerRef} style={{
        display: "flex", flex: 1,
        padding: "0 16px 16px",
        overflow: "hidden",
        minHeight: 0,
        position: "relative",
      }}>
<div style={{
  width: `${leftPct}%`,
  background: "#FFF7E3",
  borderRadius: "12px 0 0 12px",
  display: "flex", flexDirection: "column",
  padding: "24px", minHeight: 0,
  flexShrink: 0, gap: 20,
  overflowY: "scroll",
  height: "100%",
}}>
          {uploads.length === 0 && !isLoading && (
            <p style={{ fontFamily: "'Space Grotesk', sans-serif", color: "#2c2c3e", textAlign: "center", marginTop: 40 }}>
              Upload a file to see transcript and insights here.
            </p>
          )}
          {uploads.map((upload, idx) => {
            const docKey      = upload.documentId;
            const isHovered   = transcriptHover[docKey];
            const isEditing   = editingTranscript[docKey];
            const isSaving    = savingTranscript[docKey];
            const isNonEnglish  = upload.detectedLanguage && upload.detectedLanguage.toLowerCase() !== "en";
            const isShowingTranslated = showTranslated[docKey] && isNonEnglish && upload.translatedTranscript;
            const displayTranscript = isShowingTranslated ? upload.translatedTranscript : upload.transcript;
            const currentText = editedText[docKey] !== undefined ? editedText[docKey] : displayTranscript;
            const feedback    = insightsFeedback[docKey];

            return (
              <div
                key={docKey}
                onClick={() => {
                  setActiveDocId(docKey);
                  loadDocChatHistory(docKey);
                }}
                style={{
                  display: "flex", flexDirection: "column", gap: 16,
                  outline: activeDocId === docKey ? "2px solid #1C3172" : "2px solid transparent",
                  borderRadius: 10, padding: 4, cursor: "pointer", transition: "outline .15s",
                }}
              >
                {/* File label */}
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  borderBottom: "1px solid rgba(28,49,114,.15)", paddingBottom: 6,
                }}>
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none"
                    stroke="#1C3172" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                  </svg>
                  <span style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: ".75rem", fontWeight: 600, color: "#1C3172", letterSpacing: ".03em",
                  }}>
                    {upload.fileName}
                    {activeDocId === docKey && (
                      <span style={{ marginLeft: 8, color: "#00b89c", fontSize: ".7rem" }}>● active</span>
                    )}
                  </span>
                </div>

                {/* ── Transcript box ── */}
                <div style={{ display: "flex", flexDirection: "column" }}>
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
                      fontFamily: "'Syne', sans-serif", fontSize: ".82rem",
                      fontWeight: 700, color: "#fff", letterSpacing: ".06em", textTransform: "uppercase",
                    }}>Transcript</span>
                  </div>

                  <div
                    style={{ position: "relative" }}
                    onMouseEnter={() => setTranscriptHover(prev => ({ ...prev, [docKey]: true }))}
                    onMouseLeave={() => setTranscriptHover(prev => ({ ...prev, [docKey]: false }))}
                  >
                    {/* Floating action buttons */}
                    <div style={{
                      position: "absolute", top: 8, right: 8,
                      display: "flex", gap: 6, zIndex: 10,
                      opacity: isHovered || isEditing ? 1 : 0,
                      transition: "opacity .2s",
                      pointerEvents: isHovered || isEditing ? "auto" : "none",
                    }}>
                      {/* Copy button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); copyToClipboard(currentText, `transcript-${docKey}`); }}
                        title="Copy transcript"
                        style={{
                          display: "flex", alignItems: "center", gap: 5,
                          padding: "5px 10px", borderRadius: 6,
                          border: "1px solid rgba(28,49,114,.25)",
                          background: copyFlash[`transcript-${docKey}`] ? "#d4edda" : "rgba(255,255,255,.95)",
                          color: copyFlash[`transcript-${docKey}`] ? "#155724" : "#1C3172",
                          cursor: "pointer",
                          fontFamily: "'Space Grotesk', sans-serif", fontSize: ".72rem", fontWeight: 600,
                          backdropFilter: "blur(4px)", boxShadow: "0 2px 8px rgba(0,0,0,.12)",
                        }}
                      >
                        {copyFlash[`transcript-${docKey}`] ? (
                          <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Copied!</>
                        ) : (
                          <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>
                        )}
                      </button>

                      {/* Translate button — only for non-English docs */}
                      {upload.detectedLanguage && upload.detectedLanguage.toLowerCase() !== "en" && (
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (!showTranslated[docKey] && !upload.translatedTranscript) {
                              // Fetch translated transcript on demand
                              setTranslating(prev => ({ ...prev, [docKey]: true }));
                              try {
                                const res = await fetch(`${API}/document_transcript`, {
                                  method: "POST", headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ email: user?.email, document_id: docKey }),
                                });
                                const data = await res.json();
                                if (res.ok && data.translated_transcript) {
                                  setUploads(prev => prev.map(u =>
                                    u.documentId === docKey ? { ...u, translatedTranscript: data.translated_transcript } : u
                                  ));
                                }
                              } catch (_) {}
                              setTranslating(prev => ({ ...prev, [docKey]: false }));
                            }
                            setShowTranslated(prev => ({ ...prev, [docKey]: !prev[docKey] }));
                          }}
                          title={showTranslated[docKey] ? "Show original" : "Show English translation"}
                          style={{
                            display: "flex", alignItems: "center", gap: 5,
                            padding: "5px 10px", borderRadius: 6,
                            border: `1px solid ${showTranslated[docKey] ? "rgba(0,150,255,.4)" : "rgba(28,49,114,.25)"}`,
                            background: showTranslated[docKey] ? "rgba(0,150,255,.1)" : "rgba(255,255,255,.95)",
                            color: showTranslated[docKey] ? "#0055cc" : "#1C3172",
                            cursor: "pointer",
                            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".72rem", fontWeight: 600,
                            backdropFilter: "blur(4px)", boxShadow: "0 2px 8px rgba(0,0,0,.12)",
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/>
                          </svg>
                          {translating[docKey] ? "…" : showTranslated[docKey] ? "Original" : "Translate"}
                        </button>
                      )}

                      {/* Edit / Save button — wired to backend */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isEditing) {
                            handleSaveTranscript(docKey);
                          } else {
                            setEditedText(prev => ({ ...prev, [docKey]: upload.transcript }));
                            setEditingTranscript(prev => ({ ...prev, [docKey]: true }));
                          }
                        }}
                        disabled={isSaving}
                        title={isEditing ? "Save edits and regenerate insights" : "Edit transcript"}
                        style={{
                          display: "flex", alignItems: "center", gap: 5,
                          padding: "5px 10px", borderRadius: 6,
                          border: `1px solid ${isEditing ? "rgba(0,180,140,.4)" : "rgba(28,49,114,.25)"}`,
                          background: isSaving ? "rgba(0,229,204,.25)" : isEditing ? "rgba(0,229,204,.12)" : "rgba(255,255,255,.95)",
                          color: isEditing ? "#00796b" : "#1C3172",
                          cursor: isSaving ? "wait" : "pointer",
                          fontFamily: "'Space Grotesk', sans-serif", fontSize: ".72rem", fontWeight: 600,
                          backdropFilter: "blur(4px)", boxShadow: "0 2px 8px rgba(0,0,0,.12)",
                        }}
                      >
                        {isSaving ? (
                          <>⏳ Saving…</>
                        ) : isEditing ? (
                          <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Save</>
                        ) : (
                          <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</>
                        )}
                      </button>
                    </div>

                    {/* Transcript content */}
                    <div style={{
                      background: "#fffdf5",
                      border: "1px solid rgba(28,49,114,.15)",
                      borderTop: "none", borderRadius: "0 0 10px 10px",
                      padding: "16px", overflowY: "auto", maxHeight: 200,
                    }}>
                      {isEditing ? (
                        <textarea
                          value={currentText}
                          onChange={e => setEditedText(prev => ({ ...prev, [docKey]: e.target.value }))}
                          onClick={e => e.stopPropagation()}
                          style={{
                            width: "100%", minHeight: 140, resize: "vertical",
                            fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem",
                            color: "#2c2c3e", lineHeight: 1.7,
                            background: "transparent", border: "1px solid rgba(28,49,114,.2)",
                            borderRadius: 6, padding: "8px", outline: "none", boxSizing: "border-box",
                          }}
                        />
                      ) : (
                        currentText.split("\n").map((line, i) => (
                          <p key={i} style={{
                            margin: "0 0 8px", fontFamily: "'Space Grotesk', sans-serif",
                            fontSize: ".82rem", color: "#2c2c3e", lineHeight: 1.7, whiteSpace: "pre-wrap",
                          }}>{line}</p>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Insights box ── */}
                <div style={{
                  background: "#fff", borderRadius: 10, padding: "20px",
                  borderLeft: "4px solid #1C3172", boxShadow: "0 1px 6px rgba(28,49,114,.08)",
                }}>
                  <p style={{
                    margin: "0 0 12px", fontFamily: "'Syne', sans-serif",
                    fontSize: ".9rem", fontWeight: 700, color: "#1C3172",
                    textTransform: "uppercase", letterSpacing: ".06em",
                  }}>📊 Insights Summary</p>
                  {isSaving ? (
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", color: "#888" }}>
                      ⏳ Regenerating insights from edited transcript…
                    </p>
                  ) : (
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem", color: "#2c2c3e", lineHeight: 1.6 }}>
                      {formatInsights(upload.insights)}
                    </div>
                  )}
                </div>

                {/* ── Insights action bar ── */}
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 0",
                }}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <IconBtn title="Copy insights" onClick={(e) => { e.stopPropagation(); copyToClipboard(upload.insights, `insights-${docKey}`); }}>
                      {copyFlash[`insights-${docKey}`] ? (
                        <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#155724" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span style={{ color: "#155724" }}>Copied!</span></>
                      ) : (
                        <><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>
                      )}
                    </IconBtn>
                    <IconBtn title="Download insights" onClick={(e) => { e.stopPropagation(); handleDownloadInsights(upload); }}>
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>
                      Download
                    </IconBtn>
                    <IconBtn title="Share insights" onClick={(e) => { e.stopPropagation(); handleShareInsights(upload); }}>
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                      Share
                    </IconBtn>
                  </div>

                  {/* Like / Dislike */}
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setInsightsFeedback(prev => ({ ...prev, [docKey]: prev[docKey] === "like" ? null : "like" })); }}
                      title="Helpful"
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "center",
                        width: 32, height: 32, borderRadius: 8,
                        border: `1.5px solid ${feedback === "like" ? "#1C3172" : "rgba(28,49,114,.2)"}`,
                        background: feedback === "like" ? "#e8f0fe" : "transparent",
                        cursor: "pointer", padding: 0,
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="15" height="15" fill={feedback === "like" ? "#1C3172" : "none"} stroke="#1C3172" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
                        <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
                      </svg>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setInsightsFeedback(prev => ({ ...prev, [docKey]: prev[docKey] === "dislike" ? null : "dislike" })); }}
                      title="Not helpful"
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "center",
                        width: 32, height: 32, borderRadius: 8,
                        border: `1.5px solid ${feedback === "dislike" ? "#c0392b" : "rgba(28,49,114,.2)"}`,
                        background: feedback === "dislike" ? "#fdecea" : "transparent",
                        cursor: "pointer", padding: 0,
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="15" height="15" fill={feedback === "dislike" ? "#c0392b" : "none"} stroke={feedback === "dislike" ? "#c0392b" : "#1C3172"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/>
                        <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {idx < uploads.length - 1 && (
                  <div style={{ height: 1, background: "rgba(28,49,114,.2)", margin: "4px 0 8px" }} />
                )}
              </div>
            );
          })}

          {/* Hidden file input always present for empty state button */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.txt,.docx"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />

          {/* Upload another file button — only when files exist */}
          {uploads.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              {isLoading && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  background: "rgba(28,49,114,.07)",
                  border: "1px solid rgba(28,49,114,.15)",
                  borderRadius: 8, padding: "10px 16px", width: "100%", boxSizing: "border-box",
                }}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#1C3172" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1.2s linear infinite", flexShrink: 0 }}>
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
              <button
                onClick={() => fileInputRef.current?.click()}
                onMouseEnter={e => e.currentTarget.style.background = "#162a5e"}
                onMouseLeave={e => e.currentTarget.style.background = "#1C3172"}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "13px 20px", borderRadius: 10,
                  background: "#1C3172", color: "#fff",
                  border: "none", cursor: "pointer",
                  fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", fontWeight: 600,
                  transition: "background .2s",
                }}
              >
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
          )}
        </div>

        {/* ── DRAG HANDLE ── */}
        <div
          onMouseDown={onMouseDown}
          onTouchStart={onMouseDown}
          style={{
            width: 10, flexShrink: 0, background: "#050508",
            cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center",
            position: "relative", zIndex: 10,
          }}
        >
          <div
            style={{ width: 4, height: 40, background: "rgba(255,255,255,.25)", borderRadius: 4, transition: "background .2s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#00e5cc"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,.25)"}
          />
        </div>

        {/* ── RIGHT PANEL: Chat ── */}
        <div style={{
          flex: 1, background: "#1C3172",
          borderRadius: "0 12px 12px 0",
          display: "flex", flexDirection: "column", minHeight: 0,
        }}>
          {/* Chat context banner */}
          {activeDocId && (
            <div style={{
              padding: "8px 20px",
              background: "rgba(0,229,204,.08)",
              borderBottom: "1px solid rgba(0,229,204,.15)",
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: ".75rem", color: "#00e5cc",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <span>
                Chatting about: <strong style={{ color: "#fff" }}>
                  {uploads.find(u => u.documentId === activeDocId)?.fileName || activeDocId}
                </strong>
                {uploads.length > 1 && (
                  <span style={{ marginLeft: 8, color: "rgba(255,255,255,.4)" }}>
                    — click another file card to switch
                  </span>
                )}
              </span>
              {chat.length > 0 && (
                <button
                  title="Export Q&A as text file"
                  onClick={() => {
                    const fileName = uploads.find(u => u.documentId === activeDocId)?.fileName || "chat";
                    const lines = chat.map(c => `${c.type === "user" ? "Q" : "A"}: ${c.text}`).join("\n\n");
                    const blob = new Blob([`Q&A Export — ${fileName}\n========================================\n\n${lines}`], { type: "text/plain" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a"); a.href = url; a.download = `qna-${fileName}.txt`; a.click();
                    URL.revokeObjectURL(url);
                  }}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "5px 12px", borderRadius: 6,
                    background: "#fff", border: "1px solid rgba(0,0,0,.2)",
                    color: "#111", cursor: "pointer",
                    fontFamily: "'Space Grotesk', sans-serif", fontSize: ".72rem", fontWeight: 700,
                  }}
                >
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>
                  </svg>
                  Export Q&A
                </button>
              )}
            </div>
          )}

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
                {activeDocId
                  ? "Ask anything about your uploaded content…"
                  : "Upload a file or select a chat from the sidebar to start."}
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
              }}>
                {c.text}
              </div>
            ))}
            {isChatLoading && (
              <div style={{
                alignSelf: "flex-start", background: "#ffffff",
                padding: "10px 14px", borderRadius: "10px",
                fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", color: "#888",
              }}>
                Thinking…
              </div>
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
              <button
                onClick={handleSend}
                disabled={isChatLoading}
                onMouseEnter={e => e.currentTarget.style.background = "#1565c0"}
                onMouseLeave={e => e.currentTarget.style.background = "#2979ff"}
                style={{
                  width: 44, height: 44, margin: "4px",
                  borderRadius: 8, border: "none",
                  background: isChatLoading ? "#7aa7ff" : "#2979ff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: isChatLoading ? "not-allowed" : "pointer",
                  flexShrink: 0, transition: "background .2s",
                }}
              >
                <svg viewBox="0 0 24 24" fill="white" width="18" height="18">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InsightsPage;