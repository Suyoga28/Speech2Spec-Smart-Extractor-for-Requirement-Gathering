// src/components/Navbar.jsx
import { useState, useEffect } from "react";

const Navbar = ({ setPage, activeLink = "", user, handleLogout }) => {
  const [dropdownOpen,  setDropdownOpen]  = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handler = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  // Close mobile menu on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handler = (e) => {
      if (!e.target.closest("#s2s-navbar")) setMobileMenuOpen(false);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [mobileMenuOpen]);

  const linkStyle = (key) => ({
    fontSize: ".9rem", fontWeight: 500,
    background: "none", border: "none", cursor: "pointer",
    fontFamily: "'Space Grotesk', sans-serif",
    color: activeLink === key ? "#fff" : "rgba(255,255,255,.6)",
    borderBottom: activeLink === key ? "2px solid #00e5cc" : "2px solid transparent",
    paddingBottom: 2, transition: "all .2s",
  });

  const mobileLinkStyle = {
    display: "block", width: "100%", padding: "13px 24px",
    background: "none", border: "none", cursor: "pointer",
    fontFamily: "'Space Grotesk', sans-serif", fontSize: ".95rem", fontWeight: 600,
    color: "rgba(255,255,255,.8)", textAlign: "left", transition: "background .15s",
  };

  const getInitials = (name) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const avatarColors = ["#2979ff", "#00b894", "#6c5ce7", "#e17055", "#00cec9"];
  const avatarBg = user ? avatarColors[(user.name?.charCodeAt(0) || 0) % avatarColors.length] : "#2979ff";

  const NAV_LINKS = [
    { label: "Home",        key: "home",       page: "landing" },
    { label: "Get started", key: "getstarted", page: "upload"  },
    { label: "Demo",        key: "demo",       page: "demo"    },
    { label: "About",       key: "about",      page: "about"   },
  ];

  return (
    <>
      <style>{`
        @keyframes mobileMenuIn {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .s2s-mobile-link:hover { background: rgba(255,255,255,.06) !important; color: #fff !important; }
        .s2s-hamburger-bar { display: block; width: 22px; height: 2.5px; background: #fff; border-radius: 2px; transition: all .25s; }
      `}</style>

      <nav id="s2s-navbar" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: "rgba(5,5,8,.95)",
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid rgba(255,255,255,.07)",
      }}>
        {/* ── Main bar ── */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: isMobile ? "14px 20px" : "16px 40px",
        }}>
          {/* Logo */}
          <div onClick={() => { setPage("landing"); setMobileMenuOpen(false); }} style={{
            fontFamily: "'Space Grotesk', sans-serif", fontWeight: 800, fontSize: "1.2rem",
            color: "#fff", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
              {[14, 9, 18].map((h, i) => (
                <span key={i} style={{ display: "block", width: 3, height: h, borderRadius: 2, background: "#00e5cc" }} />
              ))}
            </div>
            Speech2Spec
          </div>

          {/* Right side */}
          <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 12 : 32 }}>
            {/* Desktop nav links */}
            {!isMobile && NAV_LINKS.map(nl => (
              <button key={nl.key} onClick={() => setPage(nl.page)} style={linkStyle(nl.key)}>
                {nl.label}
              </button>
            ))}

            {/* Auth — desktop */}
            {!isMobile && !user && (
              <button
                onClick={() => setPage("login")}
                onMouseEnter={e => { e.currentTarget.style.background="#fff"; e.currentTarget.style.color="#050508"; }}
                onMouseLeave={e => { e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#fff"; }}
                style={{
                  padding: "8px 22px", borderRadius: "50px",
                  fontFamily: "'Space Grotesk', sans-serif", fontSize: ".88rem", fontWeight: 600,
                  cursor: "pointer", transition: "all .25s",
                  background: "transparent", color: "#fff",
                  border: "1.5px solid rgba(255,255,255,.7)",
                }}
              >Login</button>
            )}

            {/* Avatar — always visible when logged in */}
            {user && (
              <div style={{ position: "relative" }}>
                <div
                  onClick={() => { setDropdownOpen(o => !o); setMobileMenuOpen(false); }}
                  title={user.name}
                  style={{
                    width: 36, height: 36, borderRadius: "50%",
                    background: user.avatar ? "transparent" : avatarBg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer",
                    border: "2px solid rgba(255,255,255,.25)",
                    overflow: "hidden", transition: "border-color .2s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#00e5cc"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(255,255,255,.25)"}
                >
                  {user.avatar
                    ? <img src={user.avatar} alt={user.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: ".82rem", color: "#fff" }}>
                        {getInitials(user.name)}
                      </span>
                  }
                </div>

                {dropdownOpen && (
                  <div style={{
                    position: "absolute", top: 46, right: 0,
                    background: "#1a1a2e", borderRadius: 10,
                    boxShadow: "0 8px 32px rgba(0,0,0,.5)",
                    minWidth: 180, overflow: "hidden",
                    border: "1px solid rgba(255,255,255,.08)",
                    animation: "mobileMenuIn .15s ease",
                  }}>
                    <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: ".88rem", color: "#fff", marginBottom: 2 }}>
                        {user.name}
                      </p>
                      <p style={{ fontSize: ".75rem", color: "rgba(255,255,255,.4)" }}>{user.email}</p>
                    </div>

                    {[
                      { label: "Sessions",  action: () => { setPage("insights"); setDropdownOpen(false); } },
                      { label: "Dashboard", action: () => { setPage("landing");  setDropdownOpen(false); } },
                    ].map(item => (
                      <button key={item.label} onClick={item.action} style={{
                        display: "block", width: "100%", padding: "11px 18px",
                        textAlign: "left", background: "none", border: "none",
                        fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem",
                        color: "rgba(255,255,255,.7)", cursor: "pointer", transition: "background .15s",
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,.06)"}
                      onMouseLeave={e => e.currentTarget.style.background = "none"}
                      >
                        {item.label}
                      </button>
                    ))}

                    <button onClick={() => { handleLogout(); setDropdownOpen(false); }} style={{
                      display: "block", width: "100%", padding: "11px 18px",
                      textAlign: "left", background: "none",
                      borderTop: "1px solid rgba(255,255,255,.08)", borderLeft: "none", borderRight: "none", borderBottom: "none",
                      fontFamily: "'Space Grotesk', sans-serif", fontSize: ".85rem",
                      color: "#ff6b6b", cursor: "pointer", transition: "background .15s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(255,107,107,.08)"}
                    onMouseLeave={e => e.currentTarget.style.background = "none"}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile: Login button (logged out) + Hamburger */}
            {isMobile && !user && (
              <button
                onClick={() => setPage("login")}
                style={{
                  padding: "7px 16px", borderRadius: "50px",
                  fontFamily: "'Space Grotesk', sans-serif", fontSize: ".82rem", fontWeight: 600,
                  cursor: "pointer", transition: "all .25s",
                  background: "transparent", color: "#fff",
                  border: "1.5px solid rgba(255,255,255,.5)",
                }}
              >Login</button>
            )}

            {/* Hamburger — mobile only */}
            {isMobile && (
              <button
                onClick={() => { setMobileMenuOpen(o => !o); setDropdownOpen(false); }}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex", flexDirection: "column", gap: 5 }}
                aria-label="Menu"
              >
                <span className="s2s-hamburger-bar" style={{ transform: mobileMenuOpen ? "rotate(45deg) translate(5px, 5px)" : "none" }} />
                <span className="s2s-hamburger-bar" style={{ opacity: mobileMenuOpen ? 0 : 1 }} />
                <span className="s2s-hamburger-bar" style={{ transform: mobileMenuOpen ? "rotate(-45deg) translate(5px, -5px)" : "none" }} />
              </button>
            )}
          </div>
        </div>

        {/* ── Mobile dropdown menu ── */}
        {isMobile && mobileMenuOpen && (
          <div style={{
            background: "rgba(5,5,8,.98)",
            borderTop: "1px solid rgba(255,255,255,.07)",
            animation: "mobileMenuIn .2s ease",
          }}>
            {NAV_LINKS.map(nl => (
              <button
                key={nl.key}
                className="s2s-mobile-link"
                onClick={() => { setPage(nl.page); setMobileMenuOpen(false); }}
                style={mobileLinkStyle}
              >
                {nl.label}
              </button>
            ))}
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;