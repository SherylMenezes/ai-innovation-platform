import "./StudentDashboard.css";
import StickerArt from "./StickerArt";
import mascotImage from "./institute-explorer.webp";
import { getLevelDetailsFromXp } from "../../utils/levelTitles";

// Student dashboard home — same visual language as the Level 2 (Ideate)
// page: soft-blue canvas, colourful accents per phase, playful motion.
// All data and actions come from StudentPanel via props. Classes use sd-.

const PHASES = [
  { key: "Canvas", label: "Canvas", icon: "target", color: "#2563EB", soft: "#E6EEFF" },
  { key: "Ideate", label: "Ideate", icon: "bulb", color: "#7C3AED", soft: "#F1EAFF" },
  { key: "Evaluation", label: "Evaluate", icon: "chart", color: "#C026D3", soft: "#FBE8FF" },
  { key: "Submission", label: "Submit", icon: "rocket", color: "#0D9488", soft: "#DDF7F3" },
];

const TRACKS = [
  { value: "all", label: "All" },
  { value: "school", label: "School" },
  { value: "startup", label: "Startup" },
];

const TAG_COLORS = {
  "Company Request": "#2563EB",
  Accepted: "#16A34A",
  Request: "#64748B",
  Affiliation: "#7C3AED",
  "Join Code": "#C026D3",
  Startup: "#D97706",
  Profile: "#0D9488",
};

const accent = (color, soft) => ({ "--acc": color, "--acc-soft": soft });

function Icon({ name, size = 18 }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  switch (name) {
    case "star": return <svg {...p}><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" /></svg>;
    case "rocket": return <svg {...p}><path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z" /><path d="M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z" /><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5" /></svg>;
    case "check": return <svg {...p}><polyline points="20 6 9 17 4 12" /></svg>;
    case "target": return <svg {...p}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>;
    case "bulb": return <svg {...p}><path d="M9 18h6M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" /></svg>;
    case "chart": return <svg {...p}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>;
    case "brain": return <svg {...p}><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" /><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" /></svg>;
    case "compass": return <svg {...p}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>;
    case "trophy": return <svg {...p}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1H8c-.6 0-1 .4-1 1v1h10v-1c0-.6-.4-1-1-1h-1c-.5 0-1-.4-1-1v-2.3c3-.6 5-2.9 5-6.7H4c0 3.8 2 6.1 5 6.7z" /></svg>;
    case "award": return <svg {...p}><circle cx="12" cy="8" r="6" /><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1" /></svg>;
    case "key": return <svg {...p}><circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" /></svg>;
    case "mail": return <svg {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>;
    case "bell": return <svg {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>;
    case "arrow": return <svg {...p}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>;
    case "x": return <svg {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
    case "folder": return <svg {...p}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>;
    default: return <svg {...p}><circle cx="12" cy="12" r="9" /></svg>;
  }
}

function LevelRing({ level, percent }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <div className="sd-ring" role="img" aria-label={`Level ${level}, ${percent}% to next level`}>
      <svg viewBox="0 0 90 90" width="100" height="100">
        <circle cx="45" cy="45" r={r} className="sd-ring-track" />
        <circle cx="45" cy="45" r={r} className="sd-ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
      </svg>
      <div className="sd-ring-label"><span>LVL</span><strong>{level}</strong></div>
    </div>
  );
}

function PhasePath({ index, compact = false }) {
  return (
    <div className={`sd-path ${compact ? "is-compact" : ""}`}>
      {PHASES.map((ph, i) => {
        const status = i < index ? "done" : i === index ? "current" : "todo";
        return (
          <div key={ph.key} className={`sd-path-step is-${status}`} style={accent(ph.color, ph.soft)}>
            {i > 0 && <span className="sd-path-line" />}
            <span className="sd-path-dot">{status === "done" ? <Icon name="check" size={compact ? 11 : 15} /> : <Icon name={ph.icon} size={compact ? 11 : 17} />}</span>
            {!compact && <span className="sd-path-label">{ph.label}</span>}
          </div>
        );
      })}
    </div>
  );
}

export default function StudentDashboard({
  profile,
  projects = [],
  invites = [],
  updates = [],
  stats,
  track,
  onTrackChange,
  onNavigate,
  onOpenProject,
  onAcceptInvite,
  onDeclineInvite,
}) {
  const firstName = (profile?.name || "Student").split(" ")[0];
  const lvl = getLevelDetailsFromXp(stats.totalXp);
  const toNext = Math.max(0, lvl.xpForNextLevel - lvl.xpIntoLevel);

  const focus = projects.find((p) => p.status === "active") || projects[0];
  const focusIdx = Math.max(0, Math.min(focus?.currentPhaseIndex ?? 0, 3));
  const focusPhase = PHASES[focusIdx];

  const statTiles = [
    { label: "Total XP", value: stats.totalXp.toLocaleString("en-IN"), icon: "star", color: "#F59E0B", soft: "#FFF3D6" },
    { label: "Active projects", value: stats.active, icon: "rocket", color: "#7C3AED", soft: "#F1EAFF" },
    { label: "Completion", value: `${stats.completion}%`, icon: "target", color: "#0D9488", soft: "#DDF7F3" },
    { label: "Avg AI score", value: stats.aiScore, icon: "brain", color: "#2563EB", soft: "#E6EEFF" },
  ];

  const quickActions = [
    { label: "Explore catalog", tab: "Catalog", icon: "compass", color: "#2563EB", soft: "#E6EEFF" },
    { label: "Leaderboard", tab: "Leaderboard", icon: "trophy", color: "#D97706", soft: "#FFF3DC" },
    { label: "Awards", tab: "Awards", icon: "award", color: "#C026D3", soft: "#FBE8FF" },
    { label: "Join code", tab: "Settings", icon: "key", color: "#0D9488", soft: "#DDF7F3" },
  ];

  return (
    <div className="sd-page">
      {/* HERO */}
      <section className="sd-hero">
        <div className="sd-hero-text">
          <span className="sd-hero-tag"><Icon name="star" size={13} /> Level {lvl.level} · {lvl.title}</span>
          <h1>Hey {firstName}, ready to build something great?</h1>
          <div className="sd-xp-row">
            <div className="sd-xp-bar"><div style={{ width: `${lvl.progressPercent}%` }} /></div>
            <span>{lvl.level >= 10 ? "Max level!" : `${toNext} XP to Level ${lvl.level + 1}`}</span>
          </div>
          <div className="sd-hero-actions">
            <div className="sd-tracks" role="group" aria-label="Filter by track">
              {TRACKS.map((t) => (
                <button key={t.value} className={track === t.value ? "is-active" : ""} onClick={() => onTrackChange(t.value)}>{t.label}</button>
              ))}
            </div>
            <button className="sd-hero-btn" onClick={() => onNavigate("Catalog")}><Icon name="compass" size={16} /> Find a challenge</button>
          </div>
        </div>
        <div className="sd-hero-right">
          <LevelRing level={lvl.level} percent={lvl.progressPercent} />
          <StickerArt src={mascotImage} baseRotate={2} className="sd-hero-art" />
        </div>
      </section>

      {/* STATS */}
      <section className="sd-stats">
        {statTiles.map((s, i) => (
          <div key={s.label} className="sd-stat" style={{ ...accent(s.color, s.soft), animationDelay: `${i * 0.06}s` }}>
            <span className="sd-stat-icon"><Icon name={s.icon} size={20} /></span>
            <div>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          </div>
        ))}
      </section>

      {/* CONTINUE + QUICK ACTIONS */}
      <div className="sd-row">
        {focus ? (
          <section className="sd-card sd-continue" style={accent(focusPhase.color, focusPhase.soft)}>
            <div className="sd-continue-top">
              <span className="sd-eyebrow">Continue where you left off</span>
              <span className="sd-xp-chip"><Icon name="star" size={12} /> {focus.xpEarned} XP</span>
            </div>
            <h2>{focus.challengeTitle}</h2>
            <p className="sd-muted">{focus.sponsor}</p>
            <PhasePath index={focusIdx} />
            <button className="sd-btn sd-btn--acc" onClick={() => onOpenProject(focus.id)}>
              Continue {focusPhase.label} <Icon name="arrow" size={16} />
            </button>
          </section>
        ) : (
          <section className="sd-card sd-continue sd-empty-start">
            <span className="sd-eyebrow">No projects yet</span>
            <h2>Pick your first challenge</h2>
            <button className="sd-btn sd-btn--acc" onClick={() => onNavigate("Catalog")}>Browse challenges <Icon name="arrow" size={16} /></button>
          </section>
        )}

        <section className="sd-quick">
          {quickActions.map((q) => (
            <button key={q.label} className="sd-quick-tile" style={accent(q.color, q.soft)} onClick={() => onNavigate(q.tab)}>
              <span className="sd-quick-icon"><Icon name={q.icon} size={22} /></span>
              {q.label}
            </button>
          ))}
        </section>
      </div>

      {/* PROJECTS + SIDE */}
      <div className="sd-row sd-row--main">
        <section className="sd-card">
          <div className="sd-card-head">
            <h3><Icon name="folder" size={18} /> My projects</h3>
            <button className="sd-link" onClick={() => onNavigate("Projects")}>See all <Icon name="arrow" size={14} /></button>
          </div>
          {projects.length === 0 ? (
            <p className="sd-empty">No projects in this track yet.</p>
          ) : (
            <div className="sd-projects">
              {projects.map((p) => {
                const idx = Math.max(0, Math.min(p.currentPhaseIndex ?? 0, 3));
                const ph = PHASES[idx];
                const pct = Math.round(((idx + 1) / 4) * 100);
                return (
                  <button key={p.id} className="sd-project" style={accent(ph.color, ph.soft)} onClick={() => onOpenProject(p.id)}>
                    <div className="sd-project-top">
                      <span className="sd-phase-chip"><Icon name={ph.icon} size={12} /> {ph.label}</span>
                      {p.status === "shortlisted" && <span className="sd-tag sd-tag--green">Shortlisted</span>}
                      <span className="sd-project-pct">{pct}%</span>
                    </div>
                    <h4>{p.challengeTitle}</h4>
                    <span className="sd-muted">{p.sponsor}</span>
                    <PhasePath index={idx} compact />
                    <div className="sd-project-foot">
                      <span><Icon name="star" size={12} /> {p.xpEarned} XP</span>
                      <span><Icon name="brain" size={12} /> {p.aiScore}</span>
                      <span className="sd-project-go"><Icon name="arrow" size={14} /></span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="sd-side">
          <section className="sd-card">
            <div className="sd-card-head">
              <h3><Icon name="mail" size={18} /> Invites</h3>
              {invites.length > 0 && <span className="sd-count">{invites.length}</span>}
            </div>
            {invites.length === 0 ? (
              <p className="sd-empty">No invites right now.</p>
            ) : (
              <div className="sd-invites">
                {invites.map((inv) => (
                  <div key={inv.id} className="sd-invite">
                    <span className="sd-avatar">{inv.companyName.charAt(0)}</span>
                    <div className="sd-invite-body">
                      <span className="sd-invite-co">{inv.companyName}</span>
                      <strong>{inv.title}</strong>
                      <div className="sd-invite-meta">
                        <span className="sd-xp-chip"><Icon name="star" size={11} /> {inv.xp}</span>
                        <span className="sd-tag">{inv.difficulty}</span>
                      </div>
                      <div className="sd-invite-actions">
                        <button className="sd-btn sd-btn--primary sd-btn--sm" onClick={() => onAcceptInvite(inv)}>Accept</button>
                        <button className="sd-icon-btn" onClick={() => onDeclineInvite(inv)} aria-label={`Decline ${inv.title}`} title="Decline"><Icon name="x" size={15} /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="sd-card">
            <div className="sd-card-head">
              <h3><Icon name="bell" size={18} /> Activity</h3>
            </div>
            {updates.length === 0 ? (
              <p className="sd-empty">Nothing new yet.</p>
            ) : (
              <ol className="sd-feed">
                {updates.slice(0, 6).map((u) => (
                  <li key={u.id} style={{ "--dot": TAG_COLORS[u.tag] || "#7C3AED" }}>
                    <span className="sd-feed-dot" />
                    <div>
                      <p>{u.text}</p>
                      <span>{u.tag} · {u.time}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
