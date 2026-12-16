
// src/pages/AboutPage.jsx
import React, { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";

const DM = "'Space Grotesk', sans-serif";

/* ── Intersection observer hook for scroll-in animations ── */
const useInView = (threshold = 0.18) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
};

/* ── Feature sections data ── */
const FEATURES = [
  {
    num: "01",
    title: "Listen",
    desc: "Speak naturally and let Speech2Spec capture every word with high-accuracy speech recognition. No manual typing, no reformatting — just your voice, transformed.",
    bg: "#D8C8F0",
    accent: "#6b3fa0",
    textColor: "#0a0a0f",
    img: "/images/about-listen.png",
    imgBg: "#bba8d4",
    reverse: false,
  },
  {
    num: "02",
    title: "Transcribe",
    desc: "Convert your spoken audio into clean, editable text using advanced AI models. Every nuance, pause, and phrasing captured with precision.",
    bg: "#B8D8F0",
    accent: "#004aad",
    textColor: "#0a0a0f",
    img: "/images/about-transcribe.png",
    imgBg: "#8fb8d8",
    reverse: true,
  },
  {
    num: "03",
    title: "Process",
    desc: "Analyze context and relationships using Seq2Seq Transformer & Sentence-Embeddings. Intent is understood, not just words — delivering meaning-aware outputs.",
    bg: "#F5C4BE",
    accent: "#a0332a",
    textColor: "#0a0a0f",
    img: "/images/about-process.png",
    imgBg: "#d99e98",
    reverse: false,
    imgContain: true,
  },
  {
    num: "04",
    title: "Structure",
    desc: "Transform raw speech into organized summaries, key points & specifications. What was chaotic becomes clear, actionable, and ready to share.",
    bg: "#C0DEC8",
    accent: "#1a7a3a",
    textColor: "#0a0a0f",
    img: "/images/about-structure.png",
    imgBg: "#96bea0",
    reverse: true,
  },
  {
    num: "05",
    title: "Export",
    desc: "Get structured output ready for documentation, meetings, or requirement analysis. Push directly to Jira, Notion, or PDF — your workflow, your format.",
    bg: "#F8ECA0",
    accent: "#7a6200",
    textColor: "#0a0a0f",
    img: "/images/about-export.png",
    imgBg: "#d4c670",
    reverse: false,
  },
];

/* ── Individual feature section ── */
const FeatureSection = ({ feature }) => {
  const [ref, inView] = useInView();
  const { num, title, desc, bg, accent, textColor, img, imgBg, reverse, imgContain } = feature;

  return (
    <section
      ref={ref}
      style={{
        background: bg,
        padding: "0",
        overflow: "hidden",
        minHeight: "520px",
        display: "flex",
        alignItems: "stretch",
      }}
    >
      <style>{`
        @keyframes slideInLeft  { from { opacity:0; transform:translateX(-60px) } to { opacity:1; transform:translateX(0) } }
        @keyframes slideInRight { from { opacity:0; transform:translateX(60px) }  to { opacity:1; transform:translateX(0) } }
        @keyframes fadeUp       { from { opacity:0; transform:translateY(40px) }  to { opacity:1; transform:translateY(0) } }
      `}</style>

      <div style={{
        display: "flex",
        flexDirection: reverse ? "row-reverse" : "row",
        width: "100%",
        alignItems: "stretch",
      }}>
        {/* ── Text side ── */}
        <div
          style={{
            flex: "0 0 50%",
            padding: "80px 72px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            animation: inView
              ? `${reverse ? "slideInRight" : "slideInLeft"} 0.7s ease forwards`
              : "none",
            opacity: 0,
          }}
        >
          <p style={{
            fontFamily: DM, fontWeight: 800,
            fontSize: ".75rem", letterSpacing: ".2em",
            textTransform: "uppercase",
            color: accent, marginBottom: 20, opacity: .8,
          }}>
            Step {num}
          </p>

          <h2 style={{
            fontFamily: DM, fontWeight: 800,
            fontSize: "clamp(2.8rem, 5vw, 4.5rem)",
            color: textColor, lineHeight: 1.05,
            marginBottom: 28, letterSpacing: "-.03em",
          }}>
            {title}
          </h2>

          <div style={{
            width: 48, height: 4, borderRadius: 2,
            background: accent, marginBottom: 28,
          }} />

          <p style={{
            fontFamily: DM, fontSize: "1.05rem",
            color: textColor, lineHeight: 1.85,
            opacity: .72, maxWidth: 480,
            textAlign: "justify",
          }}>
            {desc}
          </p>
        </div>

        {/* ── Image side ── */}
        <div
          style={{
            flex: "0 0 50%",
            background: imgBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            position: "relative",
            animation: inView
              ? `${reverse ? "slideInLeft" : "slideInRight"} 0.7s ease 0.12s forwards`
              : "none",
            opacity: 0,
          }}
        >
          <p style={{
            position: "absolute",
            bottom: -20, right: 20,
            fontFamily: DM, fontWeight: 800,
            fontSize: "18vw", lineHeight: 1,
            color: "rgba(255,255,255,.04)",
            userSelect: "none", pointerEvents: "none",
          }}>{num}</p>

          <img
            src={img}
            alt={title}
            style={{
              width: imgContain ? "80%" : "100%",
              height: imgContain ? "auto" : "100%",
              objectFit: imgContain ? "contain" : "cover",
              objectPosition: "center",
              display: "block",
              maxHeight: imgContain ? "460px" : "none",
              position: "relative", zIndex: 1,
            }}
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
        </div>
      </div>
    </section>
  );
};

/* ── Hero section ── */
const AboutHero = () => {
  const [ref, inView] = useInView(0.1);
  return (
    <section
      ref={ref}
      style={{
        background: "#f5edd6",
        padding: "160px 80px 120px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "linear-gradient(rgba(0,0,0,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,.04) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
        pointerEvents: "none",
      }} />

      <div style={{ maxWidth: 900, margin: "0 auto", position: "relative", zIndex: 1 }}>
        <p style={{
          fontFamily: DM, fontWeight: 600,
          fontSize: ".78rem", letterSpacing: ".2em",
          textTransform: "uppercase", color: "#004aad",
          marginBottom: 24,
          animation: inView ? "fadeUp 0.6s ease forwards" : "none",
          opacity: 0,
        }}>
          About Speech2Spec
        </p>

        <h1 style={{
          fontFamily: DM, fontWeight: 800,
          fontSize: "clamp(2.4rem, 5.5vw, 5rem)",
          color: "#0a0a0f", lineHeight: 1.08,
          letterSpacing: "-.03em",
          marginBottom: 36,
          animation: inView ? "fadeUp 0.6s ease 0.1s forwards" : "none",
          opacity: 0,
        }}>
          From spoken words<br />
          to <span style={{ color: "#004aad" }}>structured specs</span>.
        </h1>

        <div style={{
          display: "flex", gap: 48, alignItems: "flex-start",
          animation: inView ? "fadeUp 0.6s ease 0.2s forwards" : "none",
          opacity: 0,
        }}>
          {/* Paragraphs */}
          <div style={{ flex: 1 }}>
            {[
              "Speech2Spec simplifies the process of turning ideas into clear, structured specifications. Instead of spending time manually writing and organizing content, users can simply speak their thoughts and let the platform handle the rest.",
              "Built on intelligent speech recognition and language processing, Speech2Spec captures not just words, but the context behind them. This ensures that every output is coherent, well-structured, and ready to use—reducing the need for constant edits and reformatting.",
              "The platform is designed for people who work with ideas—developers defining requirements, teams planning workflows, or students building projects. By removing the friction of documentation, Speech2Spec allows users to focus on what matters most: thinking, creating, and building.",
              "At its core, Speech2Spec brings clarity and consistency to the way specifications are created, helping bridge the gap between raw ideas and execution-ready outputs.",
            ].map((para, i) => (
              <p key={i} style={{
                fontFamily: DM, fontSize: "1rem",
                color: "rgba(0,0,0,.62)", lineHeight: 1.85,
                textAlign: "justify", marginBottom: i < 3 ? 18 : 0,
              }}>{para}</p>
            ))}
          </div>

          {/* Hero image */}
          <div style={{
            flex: "0 0 420px",
            borderRadius: 16,
            overflow: "hidden",
            background: "#A8D8EA",
            aspectRatio: "4 / 4.2",
            marginLeft: "auto",
          }}>
            <img
              src="/images/about-hero.png"
              alt="About illustration"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              onError={e => { e.currentTarget.style.display = "none"; }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

/* ── Bottom CTA ── */
const AboutCTA = ({ setPage }) => {
  const [ref, inView] = useInView();
  return (
    <section
      ref={ref}
      style={{
        background: "#0a0a0f",
        padding: "100px 80px",
        textAlign: "center",
      }}
    >
      <h2 style={{
        fontFamily: DM, fontWeight: 800,
        fontSize: "clamp(2rem, 4vw, 3.2rem)",
        color: "#fff", marginBottom: 16,
        letterSpacing: "-.025em",
        animation: inView ? "fadeUp 0.6s ease forwards" : "none",
        opacity: 0,
      }}>
        Ready to turn speech into specs?
      </h2>
      <p style={{
        fontFamily: DM, fontSize: "1rem",
        color: "rgba(255,255,255,.5)", marginBottom: 40,
        animation: inView ? "fadeUp 0.6s ease 0.1s forwards" : "none",
        opacity: 0,
      }}>
        Join teams who already ship faster with Speech2Spec.
      </p>
      <button
        onClick={() => setPage("signup")}
        onMouseEnter={e => { e.currentTarget.style.background = "#00c9b1"; e.currentTarget.style.color = "#0a0a0f"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#00e5cc"; e.currentTarget.style.color = "#0a0a0f"; }}
        style={{
          padding: "16px 52px", borderRadius: 8,
          background: "#00e5cc", color: "#0a0a0f",
          border: "none", cursor: "pointer",
          fontFamily: DM, fontWeight: 800, fontSize: "1rem",
          transition: "all .25s",
          animation: inView ? "fadeUp 0.6s ease 0.2s forwards" : "none",
          opacity: 0,
        }}
      >
        Get started free →
      </button>
    </section>
  );
};

/* ── Main page ── */
const AboutPage = ({ setPage, user, handleLogout }) => (
  <div style={{ background: "#050508" }}>
    <Navbar setPage={setPage} user={user} handleLogout={handleLogout} activeLink="about" />

    <style>{`
      @keyframes fadeUp { from { opacity:0; transform:translateY(40px) } to { opacity:1; transform:translateY(0) } }
    `}</style>

    <AboutHero />

    {FEATURES.map((feature) => (
      <FeatureSection key={feature.title} feature={feature} />
    ))}

    <AboutCTA setPage={setPage} />
  </div>
);

export default AboutPage;