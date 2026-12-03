import { useState } from "react";
import RoleSelectModal from "../../../components/RoleSelectModal";
import "./LandingPageV2.css";

import mascotLaptop from "./assets/mascot-laptop.webp";
import mascotPeek from "./assets/mascot-peek.webp";
import stickerExplorer from "../../../assets/institute-explorer.webp";
import stickerGroup from "../../../assets/institute-groups.webp";
import stickerStudent from "../../../assets/institute-students.webp";
import stickerAssignments from "../../../assets/institute-assignments.webp";
import stickerReports from "../../../assets/institute-reports.webp";
import stickerChallenges from "../../../assets/institute-challenges.webp";
import stickerLeaderboard from "../../../assets/institute-leaderboard.webp";
import stickerAwards from "../../../assets/institute-awards.webp";

/**
 * Redesigned landing page (standalone — not wired into App.jsx yet).
 * Uses the project's panel colours (student purple, institute pink,
 * company blue, project navy) and the mascot sticker collection.
 * Same props as LandingPage.jsx so it can be swapped in directly:
 *   onSelectRole (roleKey, mode) => void
 *     roleKey: "student" | "institution" | "company"   mode: "login" | "signup"
 */

/* ------------------------------------------------------------------ */
/* Small building blocks                                                */
/* ------------------------------------------------------------------ */

function Sticker({ src, className = "" }) {
  return <img src={src} alt="" aria-hidden="true" className={`lp-sticker ${className}`} draggable={false} />;
}

function Sparkle({ className = "", color = "#F5B82E", size = 22 }) {
  return (
    <svg className={`lp-sparkle ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5c.6 4.9 2.6 6.9 7.5 7.5-4.9.6-6.9 2.6-7.5 7.5-.6-4.9-2.6-6.9-7.5-7.5 4.9-.6 6.9-2.6 7.5-7.5z"
        fill={color} stroke="#241A57" strokeWidth="1.6" strokeLinejoin="round" transform="translate(0 3)" />
    </svg>
  );
}

// Soft wavy divider between two section colours.
function Wave({ from, to }) {
  const fromWhite = from.toUpperCase() === "#FFFFFF";
  return (
    <div className={`lp-wave ${fromWhite ? "lp-white" : ""}`} style={fromWhite ? undefined : { background: from }} aria-hidden="true">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M0 40 C 180 80, 360 0, 540 30 S 900 80, 1080 40 S 1320 0, 1440 30 L1440 80 L0 80 Z" fill={to} />
      </svg>
    </div>
  );
}

function Icon({ name, size = 24 }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  switch (name) {
    case "canvas": return <svg {...p}><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M7 9h6M7 13h10" /><circle cx="17" cy="9" r="1.2" /></svg>;
    case "bulb": return <svg {...p}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" /></svg>;
    case "scale": return <svg {...p}><path d="M12 3v18M7 21h10M5 7h14M5 7l-3 6a3.5 3.5 0 0 0 6 0zM19 7l-3 6a3.5 3.5 0 0 0 6 0z" /></svg>;
    case "rocket": return <svg {...p}><path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2" /><path d="M12 15l-3-3a20 20 0 0 1 2-4A12 12 0 0 1 21 3c0 2.6-.8 7.2-5.7 10.5A20 20 0 0 1 12 15z" /><path d="M9 12H5s.5-2.6 1.8-3.6C8.3 7.4 11 8 11 8M12 15v4s2.6-.5 3.6-1.8C16.6 15.7 16 13 16 13" /></svg>;
    case "student": return <svg {...p}><path d="M22 9 12 4 2 9l10 5 10-5z" /><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" /></svg>;
    case "school": return <svg {...p}><path d="M3 21h18M5 21V10l7-5 7 5v11" /><path d="M10 21v-5h4v5" /></svg>;
    case "company": return <svg {...p}><rect x="4" y="3" width="11" height="18" rx="1.5" /><path d="M15 9h4a1 1 0 0 1 1 1v11M8 7h3M8 11h3M8 15h3" /></svg>;
    case "check": return <svg {...p}><polyline points="20 6 9 17 4 12" /></svg>;
    case "star": return <svg {...p}><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" /></svg>;
    case "arrow": return <svg {...p}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>;
    case "menu": return <svg {...p}><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></svg>;
    case "x": return <svg {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
    case "chat": return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
    case "send": return <svg {...p}><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>;
    case "mail": return <svg {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>;
    case "pin": return <svg {...p}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg>;
    case "linkedin": return <svg {...p}><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 0 1 4 0v4M11 10v7" /></svg>;
    case "instagram": return <svg {...p}><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" /></svg>;
    case "youtube": return <svg {...p}><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" /></svg>;
    case "x-social": return <svg {...p}><path d="M4 4l16 16M20 4 4 20" /></svg>;
    default: return <svg {...p}><circle cx="12" cy="12" r="9" /></svg>;
  }
}

/* ------------------------------------------------------------------ */
/* Content                                                              */
/* ------------------------------------------------------------------ */

const NAV = [
  { href: "#home", label: "Home" },
  { href: "#how", label: "How it works" },
  { href: "#roles", label: "For Institutions" },
  { href: "#roles", label: "For Companies" },
  { href: "#challenges", label: "Challenges" },
];

// Same colours as the level pages (Canvas blue, Ideate purple, Evaluate pink, Submit green).
const LEVELS = [
  { n: 1, title: "Problem Canvas", text: "Dig into the problem and who it really affects.", icon: "canvas", color: "#1D58D8", soft: "#CCDDFF" },
  { n: 2, title: "Ideate", text: "Mind maps, SCAMPER and more to spark ideas.", icon: "bulb", color: "#7C3AED", soft: "#DCCDFF" },
  { n: 3, title: "Evaluate", text: "Score, test and stress your best idea with AI.", icon: "scale", color: "#C2185B", soft: "#FFD3E2" },
  { n: 4, title: "Submit", text: "Pitch your solution and get real feedback.", icon: "rocket", color: "#15803D", soft: "#C4EBD2" },
];

// Panel colours: student purple, institute pink, company blue.
const ROLES = [
  {
    key: "student", title: "Students", icon: "student", sticker: stickerStudent,
    band: "linear-gradient(115deg, #4C1D95 0%, #7C3AED 60%, #4F6BED 100%)", ink: "#6D28D9", soft: "#DCCDFF",
    points: ["Solve real problems, not textbook ones", "An AI mentor that guides, not answers", "Earn XP, badges and a portfolio"],
  },
  {
    key: "institution", title: "Institutions", icon: "school", sticker: stickerAssignments,
    band: "linear-gradient(120deg, #C2185B 0%, #DB2C6C 45%, #F0507F 100%)", ink: "#C2185B", soft: "#FFD3E2",
    points: ["Assign challenges to classes in minutes", "Track every student's progress live", "Innovation-score reports for each class"],
  },
  {
    key: "company", title: "Companies", icon: "company", sticker: stickerReports,
    band: "linear-gradient(135deg, #0A1E6B 0%, #153EAC 45%, #1D58D8 80%, #3B82F6 100%)", ink: "#1D58D8", soft: "#CCDDFF",
    points: ["Post the problems you actually have", "Review ranked, AI-scored solutions", "Spot and reach young talent early"],
  },
];

// Sample cards for the design — replace with live data.
const CHALLENGES = [
  { cat: "Sustainability", tint: "#C4EBD2", ink: "#14532D", sticker: stickerChallenges, title: "Smart Campus Waste Tracker", level: "Beginner", sponsor: "Sunrise Public School" },
  { cat: "Health", tint: "#FFD3E2", ink: "#9D174D", sticker: stickerReports, title: "Clinic Queue Helper", level: "Intermediate", sponsor: "CareFirst Clinics" },
  { cat: "FinTech", tint: "#FFE6A0", ink: "#7A4A00", sticker: stickerLeaderboard, title: "Pocket-Money Planner", level: "Beginner", sponsor: "BrightBank Labs" },
  { cat: "Education", tint: "#DCCDFF", ink: "#5B21B6", sticker: stickerAssignments, title: "Peer Study Matchmaker", level: "Advanced", sponsor: "Northfield College" },
];

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export default function LandingPageV2({ onSelectRole }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [picker, setPicker] = useState({ open: false, mode: "signup" });

  const openPicker = (mode) => { setMenuOpen(false); setPicker({ open: true, mode }); };
  const choose = (role, mode = "signup") => {
    setPicker((p) => ({ ...p, open: false }));
    onSelectRole?.(role, mode);
  };

  return (
    <div className="lp">
      {/* 1. NAVBAR */}
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <a href="#home" className="lp-brand" aria-label="AI Innovation Platform home">
            <span className="lp-logo"><img src={mascotPeek} alt="" /></span>
            <span>AI Innovation Platform</span>
          </a>
          <nav className={`lp-links ${menuOpen ? "is-open" : ""}`} aria-label="Main">
            {NAV.map((l) => <a key={l.label} href={l.href} onClick={() => setMenuOpen(false)}>{l.label}</a>)}
            <div className="lp-links-actions">
              <button className="lp-btn lp-btn--outline" onClick={() => openPicker("login")}>Log in</button>
              <button className="lp-btn lp-btn--primary" onClick={() => openPicker("signup")}>Get started</button>
            </div>
          </nav>
          <button className="lp-menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label={menuOpen ? "Close menu" : "Open menu"}>
            <Icon name={menuOpen ? "x" : "menu"} />
          </button>
        </div>
      </header>

      <main>
        {/* 2. HERO (lavender) */}
        <section id="home" className="lp-section lp-hero">
          <Sparkle className="s-hero-1" size={28} />
          <Sparkle className="s-hero-2" color="#F0507F" size={18} />
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-text">
              <span className="lp-eyebrow">Learn by solving real problems</span>
              <h1 className="lp-display">Turn real problems into <em>ideas people love</em></h1>
              <p className="lp-lead">Four guided levels and an AI mentor take students from a messy real-world problem to a solution worth pitching.</p>
              <div className="lp-hero-actions">
                <button className="lp-btn lp-btn--primary lp-btn--lg" onClick={() => choose("student")}>Start a challenge <Icon name="arrow" size={18} /></button>
                <button className="lp-btn lp-btn--outline lp-btn--lg" onClick={() => openPicker("signup")}>I'm an institution / company</button>
              </div>
              <div className="lp-hero-proof">
                <span><b>4</b> guided levels</span>
                <span><b>AI</b> mentor at every step</span>
                <span><b>3</b> panels for every role</span>
              </div>
            </div>
            <div className="lp-hero-art">
              <svg className="lp-blob" viewBox="0 0 500 440" aria-hidden="true">
                <path d="M250 18c88-6 190 34 222 116 32 82-6 168-62 226-56 58-150 78-232 58S28 340 18 250 52 76 116 42c42-22 86-22 134-24z" fill="#CDB6FF" />
              </svg>
              <Sticker src={mascotLaptop} className="lp-hero-sticker" />
              <div className="lp-chip lp-chip--1"><span className="lp-chip-icon is-purple"><Icon name="check" size={14} /></span>Level 2 · Ideate done</div>
              <div className="lp-chip lp-chip--2"><span className="lp-chip-icon is-gold"><Icon name="star" size={14} /></span>+50 XP</div>
              <div className="lp-chip lp-chip--3"><span className="lp-chip-icon is-pink"><Icon name="bulb" size={14} /></span>Originality 86/100</div>
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS (white) */}
        <Wave from="#E6DAFF" to="#FFFFFF" />
        <section id="how" className="lp-section lp-how lp-white">
          <Sparkle className="s-how-1" color="#7C3AED" size={20} />
          <div className="lp-container">
            <div className="lp-head">
              <span className="lp-eyebrow">How it works</span>
              <h2 className="lp-display">Four levels from problem to <em>solution</em></h2>
            </div>
            <div className="lp-path">
              <svg className="lp-path-line" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="lpPath" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#1D58D8" /><stop offset=".4" stopColor="#7C3AED" /><stop offset=".72" stopColor="#C2185B" /><stop offset="1" stopColor="#15803D" />
                  </linearGradient>
                </defs>
                <path d="M110 330 C 200 330, 240 290, 316 285 S 480 120, 568 120 S 740 285, 821 285 S 990 120, 1073 120 S 1170 80, 1192 56" fill="none" stroke="url(#lpPath)" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 14" />
              </svg>
              <Sticker src={stickerExplorer} className="lp-path-mascot" />
              <ol className="lp-levels">
                {LEVELS.map((l) => (
                  <li key={l.n} className="lp-level" style={{ "--c": l.color, "--c-soft": l.soft }}>
                    <span className="lp-level-badge">{l.n}</span>
                    <span className="lp-tile"><Icon name={l.icon} size={22} /></span>
                    <h3>{l.title}</h3>
                    <p>{l.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 4. ROLES (student-blue tint) */}
        <Wave from="#FFFFFF" to="#DEE8FF" />
        <section id="roles" className="lp-section lp-roles">
          <div className="lp-container">
            <div className="lp-head lp-head--split">
              <div>
                <span className="lp-eyebrow">One platform, three roles</span>
                <h2 className="lp-display">Built for <em>everyone</em></h2>
                <p className="lp-lead">Students learn by doing; institutions and companies bring the problems and see the results.</p>
              </div>
              <Sticker src={stickerGroup} className="lp-roles-sticker" />
            </div>
            <div className="lp-role-grid">
              {ROLES.map((r) => (
                <article key={r.key} className="lp-card lp-role" style={{ "--ink": r.ink, "--soft": r.soft }}>
                  <div className="lp-role-top" style={{ background: r.band }}>
                    <span className="lp-tile is-white"><Icon name={r.icon} size={24} /></span>
                    <Sticker src={r.sticker} className="lp-role-sticker" />
                  </div>
                  <div className="lp-role-body">
                    <h3>{r.title}</h3>
                    <ul>
                      {r.points.map((p) => <li key={p}><span><Icon name="check" size={13} /></span>{p}</li>)}
                    </ul>
                    <button className="lp-link" onClick={() => choose(r.key)}>Get started <Icon name="arrow" size={16} /></button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. LIVE CHALLENGES (white) */}
        <Wave from="#DEE8FF" to="#FFFFFF" />
        <section id="challenges" className="lp-section lp-challenges lp-white">
          <Sparkle className="s-ch-1" color="#F0507F" size={22} />
          <div className="lp-container">
            <div className="lp-head">
              <span className="lp-eyebrow">Open right now</span>
              <h2 className="lp-display">Live <em>challenges</em> to jump into</h2>
            </div>
            <div className="lp-ch-wrap">
              <Sticker src={mascotPeek} className="lp-peek" />
              <div className="lp-ch-row">
                {CHALLENGES.map((c) => (
                  <article key={c.title} className="lp-card lp-ch" style={{ "--tint": c.tint, "--cat-ink": c.ink }}>
                    <div className="lp-ch-cover"><Sticker src={c.sticker} /></div>
                    <div className="lp-ch-body">
                      <span className="lp-cat">{c.cat}</span>
                      <h3>{c.title}</h3>
                      <p>{c.level} · {c.sponsor}</p>
                      <button className="lp-link" onClick={() => choose("student")}>View challenge <Icon name="arrow" size={16} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div className="lp-center">
              <button className="lp-btn lp-btn--primary lp-btn--lg" onClick={() => choose("student")}>See all challenges</button>
            </div>
          </div>
        </section>

        {/* 6. AI MENTOR (lavender) */}
        <Wave from="#FFFFFF" to="#E6DAFF" />
        <section className="lp-section lp-mentor">
          <Sparkle className="s-m-1" color="#7C3AED" size={24} />
          <div className="lp-container lp-mentor-grid">
            <div>
              <span className="lp-eyebrow">AI mentor</span>
              <h2 className="lp-display">Your AI mentor asks, you <em>think</em></h2>
              <p className="lp-lead">It never hands over the answer. It asks the next good question, spots gaps in your reasoning and nudges you forward — at every level.</p>
              <ul className="lp-ticks">
                <li><span className="is-purple"><Icon name="chat" size={16} /></span>Knows which level and step you're on</li>
                <li><span className="is-gold"><Icon name="bulb" size={16} /></span>Hints when you're stuck, not solutions</li>
                <li><span className="is-pink"><Icon name="check" size={16} /></span>Teachers can see how you got there</li>
              </ul>
            </div>

            {/* Built-in preview of the mentor chat (swap for a real screenshot any time). */}
            <div className="lp-chat" role="img" aria-label="Example AI mentor conversation">
              <div className="lp-chat-head">
                <span className="lp-chat-avatar"><img src={mascotPeek} alt="" /></span>
                <div>
                  <strong>AI Mentor</strong>
                  <span>Level 2 · Ideate</span>
                </div>
                <span className="lp-chat-live">Online</span>
              </div>
              <div className="lp-chat-body">
                <p className="lp-msg is-mentor">You said students skip the bins because they're in a hurry. What happens in the 10 seconds before they throw something away?</p>
                <p className="lp-msg is-student">They're walking out of the canteen, usually chatting with friends.</p>
                <p className="lp-msg is-mentor">Nice. So what could you place on that walk — without slowing anyone down?</p>
                <p className="lp-msg is-typing"><i /><i /><i /></p>
              </div>
              <div className="lp-chat-input">
                <span>Type your thinking…</span>
                <span className="lp-chat-send"><Icon name="send" size={16} /></span>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA (white section, purple card) */}
        <Wave from="#E6DAFF" to="#FFFFFF" />
        <section className="lp-section lp-cta lp-white">
          <div className="lp-container">
            <div className="lp-cta-card">
              <Sparkle className="s-cta-1" size={26} />
              <Sparkle className="s-cta-2" color="#FFFFFF" size={16} />
              <div className="lp-cta-text">
                <h2 className="lp-display">Have a problem worth solving? Let's build something <em>great.</em></h2>
                <button className="lp-btn lp-btn--white lp-btn--lg" onClick={() => choose("student")}>Start your first challenge <Icon name="arrow" size={18} /></button>
              </div>
              <Sticker src={stickerAwards} className="lp-cta-sticker" />
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <Wave from="#FFFFFF" to="#030B60" />
      <footer className="lp-footer">
        <div className="lp-container lp-foot-grid">
          <div className="lp-foot-brand">
            <div className="lp-brand is-light">
              <span className="lp-logo"><img src={mascotPeek} alt="" /></span>
              <span>AI Innovation Platform</span>
            </div>
            <p>Real problems. Real ideas. Guided by AI, owned by students.</p>
            <div className="lp-social">
              <a href="#home" aria-label="LinkedIn"><Icon name="linkedin" size={18} /></a>
              <a href="#home" aria-label="Instagram"><Icon name="instagram" size={18} /></a>
              <a href="#home" aria-label="YouTube"><Icon name="youtube" size={18} /></a>
              <a href="#home" aria-label="X"><Icon name="x-social" size={18} /></a>
            </div>
          </div>
          <div>
            <h4>Quick links</h4>
            <a href="#home">Home</a>
            <a href="#how">How it works</a>
            <a href="#challenges">Challenges</a>
          </div>
          <div>
            <h4>For roles</h4>
            <button onClick={() => choose("student")}>Students</button>
            <button onClick={() => choose("institution")}>Institutions</button>
            <button onClick={() => choose("company")}>Companies</button>
          </div>
          <div>
            <h4>Contact</h4>
            <span><Icon name="mail" size={15} /> hello@yourdomain.com</span>
            <span><Icon name="pin" size={15} /> Your city, Country</span>
          </div>
        </div>
        <div className="lp-container lp-copy">© 2026 AI Innovation Platform. All rights reserved.</div>
      </footer>

      <RoleSelectModal
        open={picker.open}
        mode={picker.mode}
        onModeChange={(mode) => setPicker((p) => ({ ...p, mode }))}
        onSelect={(role, mode) => choose(role, mode)}
        onClose={() => setPicker((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
