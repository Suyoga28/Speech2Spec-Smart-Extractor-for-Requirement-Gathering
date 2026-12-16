// src/pages/LandingPage.jsx
import React, { useEffect, useState, useRef } from "react";
import Navbar from "../components/Navbar";
import HeroCanvas from "../components/HeroCanvas";
import LoginPromptModal from "../components/LoginPromptModal";

const DM = "'Space Grotesk', sans-serif";

/* ── Slide data ── */
const SLIDES = [
  {
    num: "01",
    bg: "#0f1b4d",
    accent: "#4a9eff",
    heading: "Features",
    cards: [
      {
        visualBg: "#c8dff7",
        img: "/images/c1.png",
        title: "Add Your Data",
        desc: "Upload audio, transcripts, or text from your workflows. Bring all your raw inputs into one place.",
      },
      {
        visualBg: "#c8dff7",
        img: "/images/2.jpeg",
        title: "Review Insights",
        desc: "Understand key points, intent, and extracted details. See your information organized clearly and logically.",
      },
    ],
  },
  {
    num: "02",
    bg: "#2d0a0a",
    accent: "#ff4444",
    heading: "Features",
    cards: [
      {
        visualBg: "#ffd6d6",
        img: "/images/3.png",
        title: "Speaker Intent Detected",
        desc: "Key topics are auto-extracted and action items highlighted. Timeline is reconstructed automatically.",
      },
      {
        visualBg: "#ffd6d6",
        img: "/images/4.png",
        title: "Timeline Reconstructed",
        desc: "Every piece of information is placed in context, giving you a clear chronological view of what was said.",
      },
    ],
  },
  {
    num: "03",
    bg: "#910d91",
    accent: "#ff3399",
    heading: "Features",
    cards: [
      {
        visualBg: "#ffd6f0",
        img: "/images/5.png",
        title: "Get Requirements",
        desc: "Receive structured, ready-to-use requirements instantly. Functional and non-functional requirements generated.",
      },
      {
        visualBg: "#ffd6f0",
        img: "/images/6.png",
        title: "Export Anywhere",
        desc: "Export directly to Jira, Notion, or PDF. User stories are generated and ready for your team.",
      },
    ],
  },
];

/* ── What Is Speech2Spec Section ── */
const WhatIsSection = () => {
  const [visible, setVisible] = useState(false);
  const [pulse,   setPulse]   = useState(0); // 0=upload 1=ai 2=doc cycling
  const ref = useRef(null);

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  // Cycle the active icon automatically
  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => setPulse(p => (p + 1) % 3), 1800);
    return () => clearInterval(id);
  }, [visible]);

  const icons = [
    // Upload icon
    { accent: "#4fc3c3", node: (active) => (
      <svg viewBox="0 0 80 80" width="72" height="72" fill="none">
        <circle cx="40" cy="40" r="34" fill="#4fc3c3" opacity={active ? ".18" : ".08"} style={{ transition: "opacity .5s" }}/>
        <rect x="26" y="20" width="28" height="36" rx="5" fill="none" stroke="#4fc3c3" strokeWidth="2" opacity=".5"/>
        <path d="M40 52V34M33 41l7-7 7 7" stroke="#4fc3c3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        {[0,5,10,15,20,25,30].map((x,i) => {
          const h = [4,9,6,12,7,10,5][i];
          return <rect key={i} x={26+x} y={62-h/2} width="3" height={h} rx="1.5" fill="#4fc3c3" opacity={active ? .5 : .22} style={{ transition: "opacity .5s" }}/>;
        })}
      </svg>
    )},
    // AI brain icon
    { accent: "#004aad", node: (active) => (
      <svg viewBox="0 0 80 80" width="72" height="72" fill="none">
        <circle cx="40" cy="40" r="34" fill="#004aad" opacity={active ? ".16" : ".07"} style={{ transition: "opacity .5s" }}/>
        <circle cx="40" cy="38" r="14" stroke="#004aad" strokeWidth="2" opacity=".6"/>
        <circle cx="40" cy="38" r="5" fill="#004aad" opacity={active ? ".7" : ".3"} style={{ transition: "opacity .5s" }}/>
        {[0,51.4,102.8,154.2,205.6,257.1,308.5].map((deg, i) => {
          const r = deg * Math.PI / 180;
          return <line key={i} x1={40+Math.cos(r)*16} y1={38+Math.sin(r)*16} x2={40+Math.cos(r)*21} y2={38+Math.sin(r)*21} stroke="#004aad" strokeWidth="2" strokeLinecap="round" opacity={active ? .7 : .3} style={{ transition: "opacity .5s" }}/>;
        })}
        {active && [[-18,-18],[18,-18],[-18,18],[18,18]].map(([dx,dy],i) => (
          <circle key={i} cx={40+dx} cy={38+dy} r="2" fill="#4fc3c3" opacity=".7"/>
        ))}
      </svg>
    )},
    // Structured doc icon
    { accent: "#c97c2e", node: (active) => (
      <svg viewBox="0 0 80 80" width="72" height="72" fill="none">
        <circle cx="40" cy="40" r="34" fill="#c97c2e" opacity={active ? ".16" : ".07"} style={{ transition: "opacity .5s" }}/>
        <rect x="26" y="18" width="28" height="36" rx="4" fill="none" stroke="#c97c2e" strokeWidth="1.4" opacity=".35" strokeDasharray="3 2"/>
        <rect x="22" y="22" width="28" height="36" rx="4" fill="#fff9f2" stroke="#c97c2e" strokeWidth="2"/>
        <path d="M42 22v8h8" stroke="#c97c2e" strokeWidth="1.5" strokeLinecap="round" opacity=".4"/>
        {[32,40,48,54].map((y,i) => (
          <rect key={i} x="27" y={y} width={[16,22,14,18][i]} height="4" rx="2" fill="#c97c2e" opacity={active ? [.45,.32,.25,.18][i] : [.22,.16,.12,.09][i]} style={{ transition: "opacity .5s" }}/>
        ))}
        <circle cx="52" cy="52" r="10" fill="#fff9f2" stroke="#c97c2e" strokeWidth="2"/>
        <path d="M47.5 52l3 3.5 5-6" stroke="#c97c2e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity={active ? 1 : .5} style={{ transition: "opacity .5s" }}/>
      </svg>
    )},
  ];

  return (
    <section ref={ref} style={{ background: "#f5edd6", padding: "88px 60px 96px", overflow: "hidden" }}>
      <style>{`
        @keyframes wis-up    { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:translateY(0)} }
        @keyframes wis-pop   { from{transform:scale(.72);opacity:0} to{transform:scale(1);opacity:1} }
        @keyframes wis-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-7px)} }
        @keyframes wis-ping  { 0%{transform:scale(1);opacity:.7} 100%{transform:scale(2.2);opacity:0} }
      `}</style>

      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr",
          gap: "0 80px", alignItems: "center",
        }}>

          {/* ── LEFT: definition block ── */}
          <div style={{ opacity: visible ? 1 : 0, animation: visible ? "wis-up .6s ease both" : "none" }}>
            <p style={{
              fontFamily: DM, fontWeight: 600, fontSize: ".71rem",
              letterSpacing: ".18em", textTransform: "uppercase",
              color: "rgba(0,0,0,.36)", marginBottom: 16,
            }}>What is Speech2Spec?</p>

            <h2 style={{
              fontFamily: DM, fontWeight: 800,
              fontSize: "clamp(1.85rem, 2.8vw, 2.6rem)",
              color: "#0a0a0f", lineHeight: 1.2, margin: "0 0 24px",
            }}>
              Speech2Spec is an intelligent system that converts audio and text into{" "}
              <span style={{
                color: "#004aad",
                textDecoration: "underline",
                textDecorationColor: "rgba(0,74,173,.28)",
                textUnderlineOffset: 6,
                textDecorationThickness: 2,
              }}>structured requirements.</span>
            </h2>

            <p style={{
              fontFamily: DM, fontSize: ".88rem",
              color: "rgba(0,0,0,.52)", lineHeight: 1.92,
              margin: "0 0 32px", maxWidth: 420,
            }}>
              It simplifies requirement gathering, reduces manual effort, and enables teams to move faster from ideas to implementation. Built for developers, product managers, and teams who want efficient, accurate, and scalable documentation.
            </p>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[
                { val: "10×", label: "Faster than manual" },
                { val: "MP3 · WAV · TXT", label: "Any format" },
                { val: "Multilingual", label: "Auto-detected" },
              ].map((s, i) => (
                <div key={i} style={{
                  padding: "8px 16px", borderRadius: 40,
                  border: "1.5px solid rgba(0,0,0,.1)",
                  background: "rgba(255,255,255,.55)",
                  opacity: visible ? 1 : 0,
                  animation: visible ? `wis-up .55s ${.2 + i*.1}s ease both` : "none",
                }}>
                  <span style={{ fontFamily: DM, fontWeight: 700, fontSize: ".82rem", color: "#004aad" }}>{s.val}</span>
                  <span style={{ fontFamily: DM, fontSize: ".78rem", color: "rgba(0,0,0,.4)", marginLeft: 6 }}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: animated icon flow only ── */}
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            opacity: visible ? 1 : 0, animation: visible ? "wis-up .65s .12s ease both" : "none",
          }}>
            {icons.map((ic, i) => {
              const isActive = pulse === i;
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{
                    position: "relative",
                    animation: isActive ? "wis-float 2s ease-in-out infinite" : "none",
                  }}>
                    {isActive && (
                      <div style={{
                        position: "absolute", inset: -10, borderRadius: "50%",
                        border: `2px solid ${ic.accent}`,
                        animation: "wis-ping 1.2s ease-out infinite",
                        pointerEvents: "none",
                      }}/>
                    )}
                    <div style={{
                      borderRadius: "50%",
                      boxShadow: isActive ? `0 0 0 10px ${ic.accent}18, 0 8px 32px ${ic.accent}30` : "0 2px 12px rgba(0,0,0,.06)",
                      transition: "box-shadow .4s ease",
                      animation: visible ? `wis-pop .42s ${.28 + i*.14}s ease both` : "none",
                    }}>
                      {ic.node(isActive)}
                    </div>
                  </div>

                  {i < icons.length - 1 && (
                    <div style={{ position: "relative", width: 2, height: 56, margin: "4px 0" }}>
                      <div style={{
                        position: "absolute", left: 0, top: 0, bottom: 0, width: 2,
                        background: `linear-gradient(180deg, ${ic.accent}40, ${icons[i+1].accent}40)`,
                        borderRadius: 2,
                      }}/>
                      <div style={{
                        position: "absolute", left: "50%", transform: "translateX(-50%)",
                        width: 7, height: 7, borderRadius: "50%",
                        background: isActive ? ic.accent : icons[Math.min(i+1,2)].accent,
                        top: isActive ? "0%" : pulse > i ? "100%" : "0%",
                        transition: "top 1.8s ease, background 0.3s",
                        boxShadow: `0 0 8px ${ic.accent}88`,
                      }}/>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
};


/* ── Scroll-driven Workspace Section ── */
const WorkspaceSection = () => {
  const [slide,   setSlide]   = useState(0);
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const rect     = el.getBoundingClientRect();
      const scrolled = -rect.top;
      const total    = el.offsetHeight - window.innerHeight;
      const progress = Math.max(0, Math.min(0.999, scrolled / total));
      const newSlide = Math.min(2, Math.floor(progress * 3));
      if (newSlide !== slide) {
        setVisible(false);
        setTimeout(() => { setSlide(newSlide); setVisible(true); }, 80);
      }
      if (rect.top <= window.innerHeight * 0.85 && !visible && scrolled <= 0) setVisible(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [slide, visible]);

  const s = SLIDES[slide];

  const scrollToSlide = (i) => {
    const el = wrapRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + (i / 3) * total + total / 9, behavior: "smooth" });
  };

  return (
    <div ref={wrapRef} id="section-workspace" style={{ height: "400vh", position: "relative" }}>
      <style>{`
        @keyframes fadeSlideUp   { from { opacity:0; transform:translateY(40px) } to { opacity:1; transform:translateY(0) } }
        @keyframes fadeSlideLeft { from { opacity:0; transform:translateX(-30px) } to { opacity:1; transform:translateX(0) } }
        @keyframes fadeSlideRight{ from { opacity:0; transform:translateX(30px) } to { opacity:1; transform:translateX(0) } }
      `}</style>
      <div style={{
        position: "sticky", top: 0, height: "100vh",
        background: s.bg, transition: "background 0.7s ease",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: "0 48px", overflow: "hidden",
      }}>
        <p style={{
          position: "absolute", bottom: -40, right: 40,
          fontFamily: DM, fontWeight: 800, fontSize: "28vw",
          color: "rgba(255,255,255,.03)", lineHeight: 1,
          userSelect: "none", pointerEvents: "none", transition: "all 0.5s ease",
        }}>{s.num}</p>
        <h2
          key={`heading-${slide}`}
          style={{
            fontFamily: DM, fontWeight: 800,
            fontSize: "clamp(2rem, 4vw, 3.4rem)",
            color: "#fff", lineHeight: 1.2, marginBottom: 48,
            textAlign: "center", whiteSpace: "pre-line",
            position: "relative", zIndex: 2,
            animation: visible ? "fadeSlideUp 0.6s ease forwards" : "none", opacity: 0,
          }}
        >{s.heading}</h2>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr",
          gap: 32, position: "relative", zIndex: 2, width: "100%", maxWidth: 1100,
        }}>
          {s.cards.map((card, i) => (
            <div
              key={`${slide}-card-${i}`}
              style={{
                background: card.visualBg, borderRadius: 24, overflow: "hidden",
                display: "flex", flexDirection: "column",
                animation: visible ? `${i === 0 ? "fadeSlideLeft" : "fadeSlideRight"} 0.65s ease ${i * 0.12}s forwards` : "none",
                opacity: 0, boxShadow: "0 12px 48px rgba(0,0,0,.3)",
              }}
            >
              <div style={{
                height: 280, overflow: "hidden",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: card.visualBg, padding: "20px 20px 0",
              }}>
                <img src={card.img} alt={card.title} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "16px 16px 0 0" }} />
              </div>
              <div style={{ padding: "28px 32px 36px", background: card.visualBg }}>
                <h3 style={{ fontFamily: DM, fontWeight: 800, fontSize: "1.25rem", color: "#0a0a0f", marginBottom: 12 }}>{card.title}</h3>
                <p style={{ fontFamily: DM, fontSize: ".92rem", color: "rgba(0,0,0,.6)", lineHeight: 1.8 }}>{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
        {slide === 0 && (
          <p style={{
            position: "absolute", bottom: 32, left: "50%", transform: "translateX(-50%)",
            fontFamily: DM, fontSize: ".78rem", color: "rgba(255,255,255,.3)",
            letterSpacing: ".1em", textTransform: "uppercase", zIndex: 2, whiteSpace: "nowrap",
          }}>Scroll to continue ↓</p>
        )}
        <div style={{
          position: "absolute", right: 32, top: "50%", transform: "translateY(-50%)",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 14, zIndex: 3,
        }}>
          {SLIDES.map((_, i) => (
            <div key={i} onClick={() => scrollToSlide(i)} style={{
              width: i === slide ? 10 : 7, height: i === slide ? 10 : 7,
              borderRadius: "50%",
              background: i === slide ? s.accent : "rgba(255,255,255,.3)",
              cursor: "pointer", transition: "all .35s ease",
              boxShadow: i === slide ? `0 0 12px ${s.accent}99` : "none",
            }} />
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── How It Works Section ── */
const HowItWorksSection = () => (
  <section id="section-cards" style={{ background: "#f5edd6", padding: "80px 60px 100px" }}>
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <h2 style={{
        fontFamily: DM, fontWeight: 800,
        fontSize: "clamp(1.8rem, 3vw, 2.6rem)",
        color: "#0a0a0f", textAlign: "center", marginBottom: 56,
      }}>How It Works</h2>
      <div style={{ display: "flex", gap: 24, alignItems: "stretch", flexWrap: "wrap" }}>
        {[
          { num: "1", illustrationBg: "#b8dce8", img: "/images/card1.jpeg", title: "Add Your Data",    desc: "Upload audio, transcripts, or text from your workflows.\nBring all your raw inputs into one place." },
          { num: "2", illustrationBg: "#a8d8d8", img: "/images/card2.jpeg", title: "Review Insights",  desc: "Understand key points, intent, and extracted details.\nSee your information organized clearly and logically." },
          { num: "3", illustrationBg: "#b5b84a", img: "/images/card3.webp", title: "Get Requirements", desc: "Receive structured, ready-to-use requirements instantly.\nExport them for documentation, planning, or development." },
        ].map((card, i) => (
          <div key={i} style={{
            flex: "1 1 300px", minWidth: 300, borderRadius: 18, overflow: "hidden",
            background: "#1e3a5f", boxShadow: "0 6px 28px rgba(0,0,0,.18)",
            transition: "transform .3s ease, box-shadow .3s ease", cursor: "pointer",
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-10px) scale(1.03)"; e.currentTarget.style.boxShadow = "0 20px 50px rgba(0,0,0,.3)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0) scale(1)"; e.currentTarget.style.boxShadow = "0 6px 28px rgba(0,0,0,.18)"; }}
          >
            <div style={{ padding: "16px 16px 0" }}>
              <div style={{
                width: 42, height: 42, borderRadius: 10,
                background: "rgba(255,255,255,.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: DM, fontWeight: 800, fontSize: "1.3rem", color: "#fff",
                border: "1.5px solid rgba(255,255,255,.35)",
              }}>{card.num}</div>
            </div>
            <div style={{
              margin: "12px 16px", background: card.illustrationBg,
              borderRadius: 12, height: 200, overflow: "hidden",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <img src={card.img} alt={card.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ padding: "16px 20px 28px" }}>
              <p style={{ fontFamily: DM, fontWeight: 700, fontSize: "1rem", color: "#fff", marginBottom: 10 }}>{card.title}</p>
              <p style={{ fontSize: ".88rem", color: "rgba(255,255,255,.75)", lineHeight: 1.75, fontFamily: DM, whiteSpace: "pre-line" }}>{card.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ── Stats Section ── */
const STATS = [
  { value: 1000, suffix: "+",  label: "Audio Processed" },
  { value: 96,   suffix: "%",  label: "Accuracy" },
  { value: 30,   prefix: "> ", suffix: "s", label: "Response Time" },
  { value: 99.9, suffix: "%",  label: "Uptime", decimal: true },
];

const StatsSection = () => {
  const [counts,  setCounts]  = useState(STATS.map(() => 0));
  const [started, setStarted] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting && !started) setTimeout(() => setStarted(true), 600); },
      { threshold: 0.6 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    const duration = 2500, steps = 80, interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const ease = 1 - Math.pow(1 - step / steps, 4);
      setCounts(STATS.map(s => s.decimal ? parseFloat((ease * s.value).toFixed(1)) : Math.round(ease * s.value)));
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [started]);

  return (
    <section ref={ref} style={{
      background: "linear-gradient(135deg, #0a0a2e 0%, #1a1a6e 50%, #2a2a9e 100%)",
      padding: "120px 60px 110px",
    }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <h2 style={{
          fontFamily: DM, fontWeight: 800,
          fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)",
          color: "#fff", textAlign: "center", marginBottom: 72, lineHeight: 1.2,
        }}>Engineered for Real-Time Intelligence.</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20, marginBottom: 80 }}>
          {STATS.map((s, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.12)",
              borderRadius: 16, padding: "40px 24px 36px", textAlign: "center",
            }}>
              <p style={{ fontFamily: DM, fontWeight: 800, fontSize: "clamp(2.2rem, 4vw, 3.4rem)", color: "#a0a8ff", lineHeight: 1, marginBottom: 16 }}>
                {s.prefix || ""}{s.decimal ? counts[i].toFixed(1) : counts[i]}{s.suffix}
              </p>
              <p style={{ fontFamily: DM, fontWeight: 600, fontSize: "1rem", color: "rgba(255,255,255,.65)", lineHeight: 1.5 }}>{s.label}</p>
            </div>
          ))}
        </div>
        <h3 style={{ fontFamily: DM, fontWeight: 800, fontSize: "clamp(1.8rem, 3vw, 2.6rem)", color: "#fff", textAlign: "center" }}>
          Why Speech2Spec?
        </h3>
      </div>
    </section>
  );
};

/* ── Comparison Table ── */
const COMPARE_FEATURES = [
  "Speech-to-text", "Real-time processing", "Context understanding",
  "Insight generation", "Structured output", "End-to-end intelligence",
];
const COMPETITORS = [
  { name: "Speech2Spec", highlight: true,  values: ["check","check","limited","check","check","check"] },
  { name: "Otter.ai", highlight: false, values: ["check","check","limited","limited","limited","cross"] },
  { name: "AssemblyAI",  highlight: false, values: ["check","check","limited","limited","limited","cross"] },
  { name: "Turboscribe AI", highlight: false, values: ["check","cross","cross","cross","cross","cross"] },
];

const CheckIcon = () => (
  <div style={{ width:28, height:28, borderRadius:"50%", background:"#0a0a0f", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto" }}>
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 7L5.5 10L11.5 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </div>
);
const CrossIcon = () => (
  <div style={{ width:28, height:28, borderRadius:"50%", border:"1.5px solid rgba(0,0,0,.18)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto" }}>
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 2L8 8M8 2L2 8" stroke="rgba(0,0,0,.35)" strokeWidth="1.5" strokeLinecap="round"/></svg>
  </div>
);
const LimitedBadge = () => (
  <span style={{ fontFamily:DM, fontSize:".78rem", fontWeight:500, color:"rgba(0,0,0,.45)", display:"block", textAlign:"center" }}>Limited</span>
);

const CompareSection = () => (
  <section style={{ background: "#f5edd6", padding: "80px 60px 100px" }}>
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <h2 style={{ fontFamily:DM, fontWeight:800, fontSize:"clamp(1.8rem, 3vw, 2.6rem)", color:"#0a0a0f", textAlign:"center", marginBottom:56 }}>How We Compare</h2>
      <div style={{ maxWidth:1300, margin:"0 auto", borderRadius:16, overflow:"hidden", border:"1.5px solid rgba(0,0,0,.09)", background:"#faf8f0", boxShadow:"0 4px 32px rgba(0,0,0,.07)" }}>
        <div style={{ display:"grid", gridTemplateColumns:"200px repeat(4, 1fr)", background:"#f5edd6", borderBottom:"1.5px solid rgba(0,0,0,.09)" }}>
          <div style={{ padding:"18px 24px" }}>
            <span style={{ fontFamily:DM, fontSize:".72rem", fontWeight:600, letterSpacing:".12em", textTransform:"uppercase", color:"rgba(0,0,0,.4)" }}>Feature</span>
          </div>
          {COMPETITORS.map(c => (
            <div key={c.name} style={{ padding:"18px 12px", textAlign:"center", background:c.highlight?"#fff":"transparent", borderLeft:c.highlight?"1.5px solid rgba(0,0,0,.09)":"none", borderRight:c.highlight?"1.5px solid rgba(0,0,0,.09)":"none" }}>
              <span style={{ fontFamily:DM, fontWeight:700, fontSize:".88rem", color:c.highlight?"#e05a00":"rgba(0,0,0,.6)" }}>{c.name}</span>
            </div>
          ))}
        </div>
        {COMPARE_FEATURES.map((feature, rowIdx) => (
          <div key={feature} style={{ display:"grid", gridTemplateColumns:"200px repeat(4, 1fr)", borderBottom:rowIdx<COMPARE_FEATURES.length-1?"1px solid rgba(0,0,0,.07)":"none", background:rowIdx%2===1?"rgba(0,0,0,.018)":"transparent" }}>
            <div style={{ padding:"18px 24px", display:"flex", alignItems:"center" }}>
              <span style={{ fontFamily:DM, fontSize:".88rem", color:"rgba(0,0,0,.65)", fontWeight:500 }}>{feature}</span>
            </div>
            {COMPETITORS.map(c => (
              <div key={c.name} style={{ padding:"18px 12px", display:"flex", alignItems:"center", justifyContent:"center", background:c.highlight?"#fff":"transparent", borderLeft:c.highlight?"1.5px solid rgba(0,0,0,.09)":"none", borderRight:c.highlight?"1.5px solid rgba(0,0,0,.09)":"none" }}>
                {c.values[rowIdx]==="check"   && <CheckIcon />}
                {c.values[rowIdx]==="cross"   && <CrossIcon />}
                {c.values[rowIdx]==="limited" && <LimitedBadge />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ── Shared dark modal styles ── */
const MODAL_STYLE = `
  @keyframes fadeIn  { from { opacity:0 } to { opacity:1 } }
  @keyframes slideUp { from { opacity:0; transform:translateY(28px) } to { opacity:1; transform:translateY(0) } }
  @keyframes popIn   { from { opacity:0; transform:scale(.92) } to { opacity:1; transform:scale(1) } }
  @keyframes spin    { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
  .dm-input:focus    { outline:none; border-color:#00e5cc !important; box-shadow:0 0 0 3px rgba(0,229,204,.12); }
  .dm-submit:hover   { background:#00c9b1 !important; transform:translateY(-1px); box-shadow:0 6px 20px rgba(0,229,204,.3); }
  .dm-submit:disabled{ opacity:.4; cursor:not-allowed; transform:none !important; box-shadow:none !important; }
  .dm-upload:hover   { background:rgba(0,229,204,.08) !important; border-color:#00e5cc !important; color:#00e5cc !important; }
`;

const DarkModalShell = ({ onClose, children, maxWidth = 460 }) => (
  <div
    onClick={onClose}
    style={{
      position:"fixed", inset:0, zIndex:2000,
      background:"rgba(0,0,0,.65)",
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:24, backdropFilter:"blur(8px)",
      animation:"fadeIn .2s ease",
    }}
  >
    <style>{MODAL_STYLE}</style>
    <div
      onClick={e => e.stopPropagation()}
      style={{
        background:"#1a1c23", borderRadius:20,
        width:"100%", maxWidth,
        padding:"36px 32px 32px",
        position:"relative",
        animation:"slideUp .28s ease",
        boxShadow:"0 32px 80px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.06)",
        fontFamily: DM, maxHeight:"90vh", overflowY:"auto",
      }}
    >
      <button
        onClick={onClose}
        style={{
          position:"absolute", top:16, right:16,
          width:32, height:32, borderRadius:"50%",
          background:"rgba(255,255,255,.07)", border:"none",
          cursor:"pointer", color:"rgba(255,255,255,.5)",
          fontSize:"1rem", display:"flex", alignItems:"center", justifyContent:"center",
          transition:"background .2s",
        }}
        onMouseEnter={e => e.currentTarget.style.background="rgba(255,255,255,.14)"}
        onMouseLeave={e => e.currentTarget.style.background="rgba(255,255,255,.07)"}
      >✕</button>
      {children}
    </div>
  </div>
);

/* ── FAQ Modal ── */
const FAQS = [
  { q: "What is Speech2Spec? How does it work?",                    a: "Speech2Spec is an AI-based tool that converts spoken content or long text into clear, structured bullet-point summaries. It works by breaking input into meaningful parts, understanding context using AI and retrieval techniques, and generating concise points. This helps users quickly grasp key information, save time, and improve clarity." },
  { q: "What kind of input can I provide?",                         a: "You can use different types of input depending on your needs, such as:\n• Recorded or live speech\n• Transcripts\n• Long paragraphs or documents\nThe system is designed to handle both structured and unstructured content smoothly." },
  { q: "What makes Speech2Spec different from normal summarizers?",  a: "Unlike traditional summarizers that generate long paragraphs, Speech2Spec focuses on point-wise summaries for better clarity. It also uses RAG (Retrieval-Augmented Generation) to select the most relevant content before generating the output, improving accuracy." },
  { q: "Is the output easy to understand?",                         a: "Yes, the output is simple and user-friendly. Information is presented in short bullet points, making it easy to quickly read, understand, and remember key ideas." },
  { q: "Can I use it for academic or project work?",                a: "Yes, Speech2Spec is very useful for academic and project-related tasks. You can use it to:\n• Create quick study notes\n• Summarize lectures or meetings\n• Prepare presentations\n• Understand long research content\nIt helps you save time while still covering important points." },
  { q: "Does it support real-time processing?",                     a: "Currently, Speech2Spec works with uploaded or recorded input. It can be extended in the future to support real-time summarization during live conversations or lectures." },
  { q: "Is my data safe?",                                          a: "Yes, your data is handled securely and used only for generating summaries. It is not stored permanently unless required, ensuring privacy and safety." },
  { q: "What technologies are used in Speech2Spec?",                a: "Speech2Spec uses a combination of modern technologies, including:\n• AI language models through Ollama\n• RAG (Retrieval-Augmented Generation)\n• ChromaDB for storing and retrieving data\n• NLP techniques for understanding text\nThese work together to provide accurate and efficient summaries." },
  { q: "Can I customize the summary format?",                       a: "Yes, you can customize the output format based on your needs. You can generate:\n• Bullet-point summaries\n• Short overviews\n• Structured outputs\nThis flexibility makes the tool useful for different use cases." },
];

const FAQModal = ({ onClose }) => {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <DarkModalShell onClose={onClose} maxWidth={680}>
      <div style={{ marginBottom: 28 }}>
        <div style={{
          width:44, height:44, borderRadius:12,
          background:"rgba(0,229,204,.1)", border:"1px solid rgba(0,229,204,.25)",
          display:"flex", alignItems:"center", justifyContent:"center", marginBottom:16,
        }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#00e5cc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h3 style={{ fontWeight:800, fontSize:"1.25rem", color:"#fff", marginBottom:6 }}>Frequently Asked Questions</h3>
        <p style={{ fontSize:".85rem", color:"rgba(255,255,255,.4)", lineHeight:1.6 }}>Everything you need to know about Speech2Spec.</p>
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {FAQS.map((faq, i) => (
          <div
            key={i}
            style={{
              borderRadius:12,
              border:`1px solid ${openIndex===i ? "rgba(0,229,204,.25)" : "rgba(255,255,255,.07)"}`,
              background: openIndex===i ? "rgba(0,229,204,.04)" : "rgba(255,255,255,.03)",
              overflow:"hidden", transition:"all .2s",
            }}
          >
            <div
              onClick={() => setOpenIndex(openIndex===i ? -1 : i)}
              style={{
                display:"flex", alignItems:"center", justifyContent:"space-between",
                padding:"16px 20px", cursor:"pointer", gap:12,
              }}
            >
              <span style={{ fontFamily:DM, fontWeight:600, fontSize:".92rem", color: openIndex===i ? "#00e5cc" : "#fff", lineHeight:1.4 }}>
                {faq.q}
              </span>
              <span style={{
                width:24, height:24, borderRadius:"50%", flexShrink:0,
                background: openIndex===i ? "rgba(0,229,204,.15)" : "rgba(255,255,255,.08)",
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:".7rem", color: openIndex===i ? "#00e5cc" : "rgba(255,255,255,.5)",
                transition:"transform .25s, background .2s",
                transform: openIndex===i ? "rotate(180deg)" : "rotate(0deg)",
              }}>▼</span>
            </div>
            {openIndex===i && (
              <div style={{ padding:"0 20px 18px", animation:"slideUp .2s ease" }}>
                <div style={{ height:1, background:"rgba(0,229,204,.15)", marginBottom:14 }} />
                <p style={{ fontFamily:DM, fontSize:".88rem", color:"rgba(255,255,255,.6)", lineHeight:1.85, whiteSpace:"pre-line" }}>
                  {faq.a}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </DarkModalShell>
  );
};

/* ── Feedback Modal ── */
const FeedbackModal = ({ onClose }) => {
  const [feedback,     setFeedback]     = useState("");
  const [screenshot,   setScreenshot]   = useState(null);
  const [allowContact, setAllowContact] = useState(false);
  const [submitted,    setSubmitted]    = useState(false);
  const fileRef = useRef(null);

  const handleFile = (e) => { const f = e.target.files[0]; if (f) setScreenshot(f.name); };
  const handleSubmit = () => { if (!feedback.trim()) return; setSubmitted(true); };

  return (
    <DarkModalShell onClose={onClose}>
      {submitted ? (
        <div style={{ textAlign:"center", padding:"24px 0 16px", animation:"popIn .3s ease" }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(0,229,204,.12)", border:"2px solid #00e5cc", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", fontSize:"1.8rem" }}>✓</div>
          <p style={{ fontWeight:800, fontSize:"1.2rem", color:"#fff", marginBottom:10 }}>Thanks for your feedback!</p>
          <p style={{ fontSize:".88rem", color:"rgba(255,255,255,.45)", lineHeight:1.7 }}>We'll use it to make Speech2Spec better for everyone.</p>
          <button onClick={onClose} className="dm-submit" style={{ marginTop:28, padding:"10px 32px", borderRadius:8, background:"#00e5cc", color:"#050508", border:"none", cursor:"pointer", fontFamily:DM, fontWeight:700, fontSize:".9rem", transition:"all .2s" }}>Done</button>
        </div>
      ) : (
        <>
          <div style={{ marginBottom:28 }}>
            <div style={{ width:44, height:44, borderRadius:12, background:"rgba(0,229,204,.1)", border:"1px solid rgba(0,229,204,.25)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:16 }}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#00e5cc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
                <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
              </svg>
            </div>
            <h3 style={{ fontWeight:800, fontSize:"1.25rem", color:"#fff", marginBottom:6 }}>Send Feedback</h3>
            <p style={{ fontSize:".85rem", color:"rgba(255,255,255,.4)", lineHeight:1.6 }}>Help us improve Speech2Spec with your thoughts.</p>
          </div>

          <label style={{ display:"block", fontSize:".78rem", fontWeight:600, color:"rgba(255,255,255,.5)", marginBottom:8 }}>
            Describe your feedback <span style={{ color:"#00e5cc" }}>*</span>
          </label>
          <textarea
            className="dm-input"
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Tell us what you experienced or suggest improvements..."
            rows={5}
            style={{
              width:"100%", boxSizing:"border-box",
              background:"#12141a", border:"1.5px solid rgba(255,255,255,.1)",
              borderRadius:10, padding:"14px 16px",
              fontFamily:DM, fontSize:".9rem", color:"#fff",
              resize:"vertical", lineHeight:1.65, transition:"border-color .2s, box-shadow .2s",
            }}
          />
          <p style={{ fontSize:".75rem", color:"rgba(255,255,255,.3)", marginTop:8, marginBottom:20 }}>Avoid sharing personal or sensitive data</p>

          <p style={{ fontSize:".85rem", fontWeight:600, color:"rgba(255,255,255,.75)", marginBottom:12 }}>Add a screenshot to help us understand your issue</p>
          <input type="file" accept="image/*" ref={fileRef} onChange={handleFile} style={{ display:"none" }} />
          <button className="dm-upload" onClick={() => fileRef.current.click()} style={{
            width:"100%", padding:"11px 16px",
            border:"1.5px dashed rgba(255,255,255,.18)", borderRadius:10,
            background:"transparent", color:"rgba(255,255,255,.45)",
            fontFamily:DM, fontSize:".88rem", cursor:"pointer",
            display:"flex", alignItems:"center", justifyContent:"center", gap:8,
            transition:"all .2s",
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>
            </svg>
            {screenshot || "Attach Screenshot"}
          </button>

          <label style={{ display:"flex", alignItems:"center", gap:12, marginTop:24, marginBottom:20, cursor:"pointer" }}>
            <div onClick={() => setAllowContact(!allowContact)} style={{
              width:18, height:18, borderRadius:4, flexShrink:0,
              border:`2px solid ${allowContact ? "#00e5cc" : "rgba(255,255,255,.25)"}`,
              background: allowContact ? "#00e5cc" : "transparent",
              display:"flex", alignItems:"center", justifyContent:"center",
              transition:"all .2s", cursor:"pointer",
            }}>
              {allowContact && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="#050508" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            </div>
            <span style={{ fontSize:".85rem", color:"rgba(255,255,255,.55)", lineHeight:1.5 }}>Allow us to contact you for updates or clarification</span>
          </label>

          <p style={{ fontSize:".75rem", color:"rgba(255,255,255,.25)", lineHeight:1.7, marginBottom:24 }}>
            We may collect limited technical details to diagnose issues and improve Speech2Spec.
            Your data will be handled according to our{" "}
            <span style={{ color:"#00e5cc", cursor:"pointer", textDecoration:"underline" }}>Privacy Policy</span>.
          </p>

          <button className="dm-submit" onClick={handleSubmit} disabled={!feedback.trim()} style={{
            width:"100%", padding:"13px", background:"#00e5cc", color:"#050508",
            border:"none", borderRadius:10, fontFamily:DM, fontWeight:700, fontSize:".95rem",
            cursor: feedback.trim() ? "pointer" : "not-allowed", transition:"all .2s",
          }}>Send Feedback</button>
        </>
      )}
    </DarkModalShell>
  );
};

/* ── Contact Modal ── */
const ContactModal = ({ onClose }) => {
  const [form,      setForm]      = useState({ name:"", email:"", subject:"", message:"" });
  const [submitted, setSubmitted] = useState(false);
  const [loading,   setLoading]   = useState(false);

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));
  const handleSubmit = () => {
    if (!form.name || !form.email || !form.message) return;
    setLoading(true);
    setTimeout(() => { setLoading(false); setSubmitted(true); }, 1200);
  };
  const isValid = form.name.trim() && form.email.trim() && form.message.trim();

  return (
    <DarkModalShell onClose={onClose}>
      {submitted ? (
        <div style={{ textAlign:"center", padding:"24px 0 16px", animation:"popIn .3s ease" }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(0,229,204,.12)", border:"2px solid #00e5cc", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", fontSize:"1.8rem" }}>✓</div>
          <p style={{ fontWeight:800, fontSize:"1.2rem", color:"#fff", marginBottom:10 }}>Message sent!</p>
          <p style={{ fontSize:".88rem", color:"rgba(255,255,255,.45)", lineHeight:1.7, marginBottom:28 }}>Thanks for reaching out. We'll get back to you within 24 hours.</p>
          <button onClick={onClose} className="dm-submit" style={{ padding:"10px 32px", borderRadius:8, background:"#00e5cc", color:"#050508", border:"none", cursor:"pointer", fontFamily:DM, fontWeight:700, fontSize:".9rem", transition:"all .2s" }}>Done</button>
        </div>
      ) : (
        <>
          <div style={{ marginBottom:28 }}>
            <div style={{ width:44, height:44, borderRadius:12, background:"rgba(0,229,204,.1)", border:"1px solid rgba(0,229,204,.25)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:16 }}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#00e5cc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 0 2 2z"/>
              </svg>
            </div>
            <h3 style={{ fontWeight:800, fontSize:"1.25rem", color:"#fff", marginBottom:6 }}>Get in Touch</h3>
            <p style={{ fontSize:".85rem", color:"rgba(255,255,255,.4)", lineHeight:1.6 }}>Have a question or want to work together? We'd love to hear from you.</p>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
            {[
              { field:"name",  label:"Name",  type:"text",  placeholder:"Your name" },
              { field:"email", label:"Email", type:"email", placeholder:"you@gmail.com" },
            ].map(({ field, label, type, placeholder }) => (
              <div key={field}>
                <label style={{ display:"block", fontSize:".78rem", fontWeight:600, color:"rgba(255,255,255,.5)", marginBottom:6 }}>
                  {label} <span style={{ color:"#00e5cc" }}>*</span>
                </label>
                <input
                  className="dm-input" type={type} placeholder={placeholder}
                  value={form[field]} onChange={handleChange(field)}
                  style={{ width:"100%", boxSizing:"border-box", background:"#12141a", border:"1.5px solid rgba(255,255,255,.1)", borderRadius:10, padding:"11px 14px", fontFamily:DM, fontSize:".88rem", color:"#fff", transition:"border-color .2s, box-shadow .2s" }}
                />
              </div>
            ))}
          </div>

          <div style={{ marginBottom:12 }}>
            <label style={{ display:"block", fontSize:".78rem", fontWeight:600, color:"rgba(255,255,255,.5)", marginBottom:6 }}>
              Subject <span style={{ color:"rgba(255,255,255,.25)", fontWeight:400 }}>(optional)</span>
            </label>
            <input
              className="dm-input" type="text" placeholder="What's this about?"
              value={form.subject} onChange={handleChange("subject")}
              style={{ width:"100%", boxSizing:"border-box", background:"#12141a", border:"1.5px solid rgba(255,255,255,.1)", borderRadius:10, padding:"11px 14px", fontFamily:DM, fontSize:".88rem", color:"#fff", transition:"border-color .2s, box-shadow .2s" }}
            />
          </div>

          <div style={{ marginBottom:24 }}>
            <label style={{ display:"block", fontSize:".78rem", fontWeight:600, color:"rgba(255,255,255,.5)", marginBottom:6 }}>
              Message <span style={{ color:"#00e5cc" }}>*</span>
            </label>
            <textarea
              className="dm-input" placeholder="Tell us what's on your mind…" rows={4}
              value={form.message} onChange={handleChange("message")}
              style={{ width:"100%", boxSizing:"border-box", background:"#12141a", border:"1.5px solid rgba(255,255,255,.1)", borderRadius:10, padding:"11px 14px", fontFamily:DM, fontSize:".88rem", color:"#fff", resize:"vertical", lineHeight:1.65, transition:"border-color .2s, box-shadow .2s" }}
            />
          </div>

          <button className="dm-submit" onClick={handleSubmit} disabled={!isValid || loading} style={{
            width:"100%", padding:"13px", background:"#00e5cc", color:"#050508",
            border:"none", borderRadius:10, fontFamily:DM, fontWeight:700, fontSize:".95rem",
            cursor: isValid && !loading ? "pointer" : "not-allowed", transition:"all .2s",
            display:"flex", alignItems:"center", justifyContent:"center", gap:8,
          }}>
            {loading ? (
              <>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#050508" strokeWidth="2.5" strokeLinecap="round" style={{ animation:"spin 1s linear infinite" }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                </svg>
                Sending…
              </>
            ) : "Send Message"}
          </button>
        </>
      )}
    </DarkModalShell>
  );
};

/* ── SVG Icons ── */
const SOCIAL_LINKS = [
  { name: "Twitter / X", href: "https://twitter.com",   icon: <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.256 5.626 5.908-5.626zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg> },
  { name: "LinkedIn",    href: "https://linkedin.com",  icon: <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg> },
  { name: "GitHub",      href: "https://github.com",    icon: <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg> },
  { name: "Instagram",   href: "https://instagram.com", icon: <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg> },
];

const FOOTER_COLS = [
  {
    label: "Speech2Spec",
    links: [
      { text: "Home",        action: null },
      { text: "Get Started", action: "getStarted" },
      { text: "Demo",        action: "demo" },
      { text: "About",       action: "about" },
      { text: "Login",       action: "login" },
    ],
  },
  {
    label: "Support",
    links: [
      { text: "FAQs",       action: "faq" },
      { text: "Contact Us", action: "contact" },
      { text: "Feedback",   action: "feedback" },
    ],
  },
  {
    label: "Legal",
    links: [
      { text: "Privacy Policy", action: "terms" },
      { text: "Terms Of Use",   action: "terms" },
    ],
  },
];

const Footer = ({ setShowFAQ, setShowFeedback, setShowContact, setPage, handleGetStarted }) => (
  <footer style={{ background: "#050508", padding: "72px 80px 48px" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:"48px 40px", marginBottom:64 }}>
        <div style={{ flex:"0 0 auto", maxWidth:260 }}>
          <p style={{ fontFamily:DM, fontWeight:800, fontSize:"1.55rem", color:"#fff", marginBottom:12, letterSpacing:"-.02em" }}>Speech2Spec</p>
          <p style={{ fontFamily:DM, fontSize:".85rem", color:"rgba(255,255,255,.38)", lineHeight:1.75, marginBottom:28 }}>Turn speech into structured requirements — instantly.</p>
          <div style={{ display:"flex", gap:16, alignItems:"center" }}>
            {SOCIAL_LINKS.map(s => (
              <a key={s.name} href={s.href} target="_blank" rel="noreferrer" title={s.name}
                style={{ color:"rgba(255,255,255,.4)", textDecoration:"none", transition:"color .2s", display:"flex", alignItems:"center" }}
                onMouseEnter={e => e.currentTarget.style.color="#00e5cc"}
                onMouseLeave={e => e.currentTarget.style.color="rgba(255,255,255,.4)"}
              >{s.icon}</a>
            ))}
          </div>
        </div>

        <div style={{ display:"flex", gap:"40px 72px", flexWrap:"wrap", flex:"1 1 auto", justifyContent:"flex-end" }}>
          {FOOTER_COLS.map(col => (
            <div key={col.label} style={{ minWidth:120 }}>
              <p style={{ fontFamily:DM, fontWeight:700, fontSize:".82rem", color:"#fff", marginBottom:20, letterSpacing:".08em", textTransform:"uppercase" }}>{col.label}</p>
              {col.links.map(link => (
                <p
                  key={link.text}
                  onClick={
                    link.action === "faq"       ? () => setShowFAQ(true)      :
                    link.action === "feedback"  ? () => setShowFeedback(true) :
                    link.action === "contact"   ? () => setShowContact(true)  :
                    link.action === "terms"     ? () => setPage("terms")      :
                    link.action === "getStarted"? () => handleGetStarted()    :
                    link.action === "about"     ? () => setPage("about")      :
                    link.action === "demo"      ? () => setPage("demo")       :
                    link.action === "login"     ? () => setPage("login")      :
                    undefined
                  }
                  style={{ fontSize:".88rem", color:"rgba(255,255,255,.45)", marginBottom:14, cursor:link.action?"pointer":"default", fontFamily:DM, fontWeight:400, transition:"color .2s", lineHeight:1.4 }}
                  onMouseEnter={e => { if (link.action) e.currentTarget.style.color="#00e5cc"; else e.currentTarget.style.color="rgba(255,255,255,.65)"; }}
                  onMouseLeave={e => e.currentTarget.style.color="rgba(255,255,255,.45)"}
                >{link.text}</p>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop:"1px solid rgba(255,255,255,.08)", paddingTop:28, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
        <p style={{ fontSize:".75rem", color:"rgba(255,255,255,.2)", fontFamily:DM }}>© {new Date().getFullYear()} Speech2Spec. All rights reserved.</p>
        <p style={{ fontSize:".75rem", color:"rgba(255,255,255,.2)", fontFamily:DM }}>Built with ♥ for teams who move fast.</p>
      </div>
    </div>
  </footer>
);

/* ── Landing Page ── */
const LandingPage = ({ setPage, user, requireAuth, handleLogout }) => {
  const [showModal,    setShowModal]    = useState(false);
  const [showFAQ,      setShowFAQ]      = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showContact,  setShowContact]  = useState(false);
  const [toast,        setToast]        = useState("");

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2800); };

  const handleGetStarted = () => {
    if (user) setPage("upload");
    else setShowModal(true);
  };

  return (
    <div>
      <Navbar setPage={setPage} user={user} handleLogout={handleLogout} />

      {showFAQ      && <FAQModal      onClose={() => setShowFAQ(false)} />}
      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}
      {showContact  && <ContactModal  onClose={() => setShowContact(false)} />}

      {toast && (
        <div style={{
          position:"fixed", bottom:32, left:"50%", transform:"translateX(-50%)",
          background:"#1a1c23", color:"#fff",
          border:"1px solid rgba(0,229,204,.3)", borderRadius:10, padding:"13px 24px",
          fontFamily:DM, fontSize:".9rem", fontWeight:500,
          boxShadow:"0 8px 32px rgba(0,0,0,.4)", zIndex:3000, whiteSpace:"nowrap",
          display:"flex", alignItems:"center", gap:10, animation:"slideUp .25s ease",
        }}>
          <span style={{ fontSize:"1rem" }}>🔒</span>{toast}
        </div>
      )}

      {showModal && (
        <LoginPromptModal
          onLogin={() => { setShowModal(false); requireAuth("upload"); }}
          onClose={() => setShowModal(false)}
        />
      )}

      <section id="section-hero" style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", position:"relative", overflow:"hidden", background:"#050508" }}>
        <HeroCanvas />
        <div style={{ position:"relative", zIndex:2, display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", gap:28 }}>
          <p style={{ fontFamily:DM, fontSize:"clamp(1.1rem, 2.5vw, 1.35rem)", fontWeight:600, letterSpacing:".12em", color:"rgba(255,255,255,.7)", textTransform:"uppercase" }}>
            Speak. Analyze. Extract. Deliver.
          </p>
          <button
            onClick={handleGetStarted}
            onMouseEnter={e => { e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 8px 32px rgba(0,229,204,.25)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform="none"; e.currentTarget.style.boxShadow="none"; }}
            style={{ padding:"14px 42px", borderRadius:8, fontFamily:DM, fontSize:"1rem", fontWeight:700, background:"#fff", color:"#050508", border:"none", cursor:"pointer", transition:"all .25s" }}
          >Get started</button>
        </div>
      </section>

      <WhatIsSection />
      <WorkspaceSection />
      <HowItWorksSection />
      <StatsSection />
      <CompareSection />
      <Footer
        setShowFAQ={setShowFAQ}
        setShowFeedback={() => {
          if (user) setShowFeedback(true);
          else { showToast("Please log in to send feedback."); setTimeout(() => setPage("login"), 1200); }
        }}
        setShowContact={setShowContact}
        setPage={setPage}
        handleGetStarted={handleGetStarted}
      />
    </div>
  );
};

export default LandingPage;