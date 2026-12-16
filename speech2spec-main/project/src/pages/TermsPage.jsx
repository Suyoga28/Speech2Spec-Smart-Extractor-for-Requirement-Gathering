// src/pages/TermsPage.jsx
import React, { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";

const DM = "'Space Grotesk', sans-serif";

const TERMS_OF_USE_SECTIONS = [
  {
    id: "tou-who",
    title: "Who Can Use Speech2Spec",
    body: "Speech2Spec is intended for users who meet the minimum legal age required to use online services in their region. By using the platform, you confirm that you are eligible to do so or have appropriate consent.",
  },
  {
    id: "tou-your-use",
    title: "Your Use of the Services",
    body: "You may use Speech2Spec for personal, educational, and informational purposes. You agree to use the Services responsibly and in compliance with all applicable laws and regulations.\n\nYou must not misuse the Services or attempt to interfere with their normal operation. This includes activities such as disrupting the platform, accessing it in unauthorized ways, or using it for harmful or illegal purposes.",
  },
  {
    id: "tou-content",
    title: "Your Content",
    body: "When you use Speech2Spec, you may provide input such as speech recordings, transcripts, or text (\"Your Content\"). Your Content remains yours.\n\nTo provide the Services, you grant us permission to process and analyze your content. This includes using it to generate summaries, improve system performance, and enhance user experience. This permission is limited to what is necessary to operate the platform.",
  },
  {
    id: "tou-ai",
    title: "AI-Generated Output",
    body: "Speech2Spec uses AI models to generate summaries and structured outputs. While we aim for accuracy and usefulness, results may not always be complete or error-free.\n\nYou are responsible for reviewing outputs and verifying important information before relying on them.",
  },
  {
    id: "tou-acceptable",
    title: "Acceptable Use",
    body: "You agree not to:",
    bullets: [
      "Use the Services for unlawful or harmful purposes",
      "Upload or process content that violates the rights of others",
      "Attempt to reverse engineer, disrupt, or damage the platform",
      "Interfere with other users' access to the Services",
    ],
    bodyAfter: "We may take appropriate action if these Terms are violated.",
  },
  {
    id: "tou-ip",
    title: "Intellectual Property",
    body: "All rights related to Speech2Spec, including its design, features, and underlying technology, are owned by us or our licensors. These Terms do not grant you ownership of any part of the Services.\n\nYou may not copy, modify, distribute, or reuse any part of the platform without permission.",
  },
  {
    id: "tou-changes-services",
    title: "Changes to the Services",
    body: "We may update, modify, or discontinue parts of the Services at any time to improve functionality or performance. We are not obligated to provide notice for every change.",
  },
  {
    id: "tou-termination",
    title: "Termination",
    body: "We reserve the right to suspend or terminate access to the Services if you violate these Terms or misuse the platform.\n\nYou may stop using Speech2Spec at any time.",
  },
  {
    id: "tou-liability",
    title: "Limitation of Liability",
    body: "Speech2Spec is provided as a tool to assist users. To the extent permitted by law, we are not liable for any direct or indirect damages resulting from the use of the Services or reliance on generated outputs.",
  },
  {
    id: "tou-changes",
    title: "Changes to These Terms",
    body: "We may update these Terms from time to time. When we do, we will revise the effective date. Continued use of the Services after changes means you accept the updated Terms.",
  },
  {
    id: "tou-contact",
    title: "Contact Us",
    body: "If you have any questions about these Terms, please contact us through the support section.",
  },
];

const PRIVACY_SECTIONS = [
  {
    id: "pp-applicability",
    title: "Applicability of this Policy",
    body: "This Privacy Policy applies to your use of Speech2Spec, including its web interface, features, and any related interactions. It does not apply to third-party services or tools that may integrate with or link to our platform.",
  },
  {
    id: "pp-collect",
    title: "Information We Collect",
    body: "When you use Speech2Spec, we process information you provide, such as speech input, transcripts, or text content. This information is necessary for generating summaries and enabling the core functionality of the platform.\n\nWe may also collect limited usage data, such as how features are used, to improve system performance and user experience. Like most online services, basic technical data (such as device or browser information) may also be collected automatically.",
  },
  {
    id: "pp-use",
    title: "How We Use Information",
    body: "We use the information we collect to operate, maintain, and improve our Services. This includes generating summaries, enhancing accuracy, fixing issues, and developing new features.\n\nWe may also use this data to ensure the security of the platform, prevent misuse, and comply with legal obligations where required.",
  },
  {
    id: "pp-shared",
    title: "How Information is Shared",
    body: "Speech2Spec does not sell or rent your personal data. Information may only be shared when necessary to:",
    bullets: [
      "Provide the service (such as processing your input)",
      "Comply with legal requirements",
      "Protect the security and integrity of the platform",
    ],
    bodyAfter: "We do not control how third-party services handle your data if you choose to use them.",
  },
  {
    id: "pp-retention",
    title: "Data Retention",
    body: "We retain information only for as long as necessary to provide the Services and fulfill the purposes described in this policy. In many cases, user input is processed temporarily and not stored permanently.\n\nRetention periods may vary depending on system requirements, improvements, or legal obligations.",
  },
  {
    id: "pp-security",
    title: "Security",
    body: "We take reasonable measures to protect your information from unauthorized access, misuse, or loss. However, no system can guarantee complete security, especially when data is transmitted over the internet.",
  },
  {
    id: "pp-control",
    title: "User Control and Choices",
    body: "You have control over the information you provide to Speech2Spec. You can decide what content to upload or process through the platform.\n\nIf you choose not to provide certain information, some features of the Services may not function properly.",
  },
  {
    id: "pp-age",
    title: "Age Limitations",
    body: "Speech2Spec is intended for users who meet the minimum legal age required to use online services in their region. If you are below this age, you should not use the platform without appropriate consent.",
  },
  {
    id: "pp-changes",
    title: "Changes to this Policy",
    body: "We may update this Privacy Policy from time to time as our Services evolve. When we do, we will update the effective date and reflect changes on this page. Continued use of the Services indicates your acceptance of the updated policy.",
  },
  {
    id: "pp-contact",
    title: "Contact Us",
    body: "If you have any questions about this Privacy Policy or how your data is handled, please contact us through the support section.",
  },
];

/* ── Section Block ── */
const SectionBlock = ({ id, title, body, bullets, bodyAfter }) => (
  <div id={id} style={{ marginBottom: 48, scrollMarginTop: 100 }}>
    <h2 style={{
      fontFamily: DM, fontWeight: 800,
      fontSize: "clamp(1.1rem, 2vw, 1.3rem)",
      color: "#0a0a0f", marginBottom: 14, lineHeight: 1.3,
    }}>{title}</h2>
    {body && (
      <p style={{
        fontFamily: DM, fontSize: "1rem",
        color: "rgba(0,0,0,.65)", lineHeight: 1.85,
        whiteSpace: "pre-line", marginBottom: bullets ? 14 : 0,
      }}>{body}</p>
    )}
    {bullets && (
      <ul style={{ margin: "0 0 14px 0", paddingLeft: 20 }}>
        {bullets.map((b, i) => (
          <li key={i} style={{
            fontFamily: DM, fontSize: "1rem",
            color: "rgba(0,0,0,.65)", lineHeight: 1.85, marginBottom: 6,
          }}>{b}</li>
        ))}
      </ul>
    )}
    {bodyAfter && (
      <p style={{
        fontFamily: DM, fontSize: "1rem",
        color: "rgba(0,0,0,.65)", lineHeight: 1.85,
      }}>{bodyAfter}</p>
    )}
  </div>
);

/* ── Terms Page ── */
const TermsPage = ({ setPage, user, handleLogout }) => {
  const [activeAnchor, setActiveAnchor] = useState("");
  const contentRef = useRef(null);

  const allSections = [...TERMS_OF_USE_SECTIONS, ...PRIVACY_SECTIONS];

  /* Track which section is in view for sidebar highlight */
  useEffect(() => {
    const onScroll = () => {
      for (let i = allSections.length - 1; i >= 0; i--) {
        const el = document.getElementById(allSections[i].id);
        if (el && el.getBoundingClientRect().top <= 140) {
          setActiveAnchor(allSections[i].id);
          return;
        }
      }
      setActiveAnchor("");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div style={{ background: "#f5edd6", minHeight: "100vh" }}>
      <Navbar setPage={setPage} user={user} handleLogout={handleLogout} activeLink="" />

      {/* ── Page Header ── */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "80px 60px 0" }}>
        <h1 style={{
          fontFamily: DM, fontWeight: 800,
          fontSize: "clamp(2.4rem, 5vw, 3.8rem)",
          color: "#0a0a0f", marginBottom: 48,
        }}>Terms & Policies</h1>
      </div>

      {/* ── Body: Sidebar + Content ── */}
      <div style={{
        maxWidth: 1200, margin: "0 auto",
        padding: "0 60px 100px",
        display: "flex", gap: 80, alignItems: "flex-start",
      }}>

        {/* ── Sidebar ── */}
        <aside style={{ width: 220, flexShrink: 0, position: "sticky", top: 100 }}>

          {/* ── Terms of Use group ── */}
          <p
            onClick={() => scrollToSection(TERMS_OF_USE_SECTIONS[0].id)}
            style={{
              fontFamily: DM, fontWeight: 700, fontSize: ".95rem",
              color: "#0a0a0f", cursor: "pointer", marginBottom: 10,
              paddingLeft: 14, borderLeft: "3px solid #0a0a0f",
            }}
          >
            Terms of use
          </p>
          <div style={{ paddingLeft: 14, borderLeft: "1px solid rgba(0,0,0,.12)", marginBottom: 20 }}>
            {TERMS_OF_USE_SECTIONS.map((s) => (
              <p
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                style={{
                  fontFamily: DM, fontSize: ".82rem",
                  fontWeight: activeAnchor === s.id ? 600 : 400,
                  color: activeAnchor === s.id ? "#0a0a0f" : "rgba(0,0,0,.4)",
                  cursor: "pointer", marginBottom: 10, lineHeight: 1.4,
                  transition: "color .2s",
                }}
                onMouseEnter={e => e.currentTarget.style.color = "#0a0a0f"}
                onMouseLeave={e => e.currentTarget.style.color = activeAnchor === s.id ? "#0a0a0f" : "rgba(0,0,0,.4)"}
              >{s.title}</p>
            ))}
          </div>

          {/* ── Privacy Policy group ── */}
          <p
            onClick={() => scrollToSection(PRIVACY_SECTIONS[0].id)}
            style={{
              fontFamily: DM, fontWeight: 700, fontSize: ".95rem",
              color: "#0a0a0f", cursor: "pointer", marginBottom: 10,
              paddingLeft: 14, borderLeft: "3px solid #0a0a0f",
            }}
          >
            Privacy Policy
          </p>
          <div style={{ paddingLeft: 14, borderLeft: "1px solid rgba(0,0,0,.12)" }}>
            {PRIVACY_SECTIONS.map((s) => (
              <p
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                style={{
                  fontFamily: DM, fontSize: ".82rem",
                  fontWeight: activeAnchor === s.id ? 600 : 400,
                  color: activeAnchor === s.id ? "#0a0a0f" : "rgba(0,0,0,.4)",
                  cursor: "pointer", marginBottom: 10, lineHeight: 1.4,
                  transition: "color .2s",
                }}
                onMouseEnter={e => e.currentTarget.style.color = "#0a0a0f"}
                onMouseLeave={e => e.currentTarget.style.color = activeAnchor === s.id ? "#0a0a0f" : "rgba(0,0,0,.4)"}
              >{s.title}</p>
            ))}
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main ref={contentRef} style={{ flex: 1, minWidth: 0, paddingTop: 4 }}>

          {/* ── Terms of Use ── */}
          <div style={{ marginBottom: 52 }}>
            <p style={{ fontFamily: DM, fontWeight: 600, fontSize: ".85rem", color: "rgba(0,0,0,.4)", marginBottom: 18 }}>
              Last updated: April 13, 2026
            </p>
            <p style={{ fontFamily: DM, fontSize: "1rem", color: "rgba(0,0,0,.65)", lineHeight: 1.85 }}>
              These Terms of Use govern your access to and use of Speech2Spec and its services. By using Speech2Spec, you agree to these Terms and our Privacy Policy. If you do not agree, please do not use the Services.
            </p>
          </div>
          <div style={{ borderTop: "1px solid rgba(0,0,0,.1)", marginBottom: 52 }} />
          {TERMS_OF_USE_SECTIONS.map((s) => <SectionBlock key={s.id} {...s} />)}

          {/* ── Divider between sections ── */}
          <div style={{ borderTop: "2px solid rgba(0,0,0,.12)", margin: "60px 0" }} />

          {/* ── Privacy Policy ── */}
          <div style={{ marginBottom: 52 }}>
            <p style={{ fontFamily: DM, fontWeight: 600, fontSize: ".85rem", color: "rgba(0,0,0,.4)", marginBottom: 18 }}>
              Last updated: April 13, 2026
            </p>
            <p style={{ fontFamily: DM, fontSize: "1rem", color: "rgba(0,0,0,.65)", lineHeight: 1.85 }}>
              This Privacy Policy describes how Speech2Spec collects, uses, and handles information when you use our platform and services. It also explains the choices you have regarding your information.{"\n"}By using Speech2Spec, you agree to this Privacy Policy. If you do not agree, please do not use the Services.
            </p>
          </div>
          <div style={{ borderTop: "1px solid rgba(0,0,0,.1)", marginBottom: 52 }} />
          {PRIVACY_SECTIONS.map((s) => <SectionBlock key={s.id} {...s} />)}

        </main>
      </div>
    </div>
  );
};

export default TermsPage;