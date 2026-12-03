import { useEffect, useState } from "react";
import "./StudentSidebar.css";
import { getLevelDetailsFromXp } from "../../utils/levelTitles";

// Student Panel sidebar: brand + collapse toggle, profile/XP card, grouped
// navigation with count badges, Settings pinned to the bottom. Collapses to
// an icon rail (with hover tooltips) and does so automatically below 900px.

const ICONS = {
  Dashboard: <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>,
  Projects: <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" /></>,
  Catalog: <><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></>,
  Submissions: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" x2="8" y1="13" y2="13" /><line x1="16" x2="8" y1="17" y2="17" /></>,
  Leaderboard: <><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1H8c-.6 0-1 .4-1 1v1h10v-1c0-.6-.4-1-1-1h-1c-.5 0-1-.4-1-1v-2.3c3-.6 5-2.9 5-6.7H4c0 3.8 2 6.1 5 6.7z" /></>,
  Reports: <><line x1="18" x2="18" y1="20" y2="10" /><line x1="12" x2="12" y1="20" y2="4" /><line x1="6" x2="6" y1="20" y2="14" /></>,
  Awards: <><circle cx="12" cy="8" r="6" /><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1" /></>,
  Settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  toggle: <><rect width="18" height="18" x="3" y="3" rx="3" /><path d="M9 3v18" /></>,
};

const GROUPS = [
  { label: "Overview", items: [{ key: "Dashboard", label: "Dashboard", color: "#7C3AED" }] },
  {
    label: "Workspace",
    items: [
      { key: "Projects", label: "My Projects", color: "#2563EB" },
      { key: "Catalog", label: "Challenge Catalog", color: "#0D9488" },
      { key: "Submissions", label: "Submissions", color: "#C026D3" },
    ],
  },
  {
    label: "Insights",
    items: [
      { key: "Leaderboard", label: "Leaderboard", color: "#D97706" },
      { key: "Reports", label: "Reports", color: "#2563EB" },
      { key: "Awards", label: "Awards", color: "#E11D48" },
    ],
  },
];

function Svg({ children, size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const narrowQuery = "(max-width: 900px)";
const isNarrow = () => typeof window !== "undefined" && window.matchMedia?.(narrowQuery).matches;

export default function StudentSidebar({ activeTab, onSelect, collapsed, onToggle, profile, totalXp = 0, badges = {} }) {
  // Below 900px the sidebar is always a rail, whatever the saved preference.
  const [narrow, setNarrow] = useState(isNarrow);
  useEffect(() => {
    const mq = window.matchMedia?.(narrowQuery);
    if (!mq) return undefined;
    const onChange = (e) => setNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const rail = collapsed || narrow;
  const name = profile?.name || "Student";
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const lvl = getLevelDetailsFromXp(totalXp);

  const navItem = (it) => {
    const active = activeTab === it.key;
    const badge = badges[it.key];
    return (
      <li key={it.key}>
        <button
          type="button"
          className={`ss-item ${active ? "is-active" : ""}`}
          style={{ "--item": it.color }}
          onClick={() => onSelect(it.key)}
          aria-current={active ? "page" : undefined}
          aria-label={rail ? it.label : undefined}
          data-tip={it.label}
        >
          <span className="ss-item-icon"><Svg>{ICONS[it.key]}</Svg></span>
          <span className="ss-item-label">{it.label}</span>
          {badge > 0 && <span className="ss-badge">{badge}</span>}
        </button>
      </li>
    );
  };

  return (
    <aside className={`ss-sidebar ${rail ? "is-rail" : ""}`} aria-label="Student navigation">
      <div className="ss-head">
        <button type="button" className="ss-brand" onClick={() => onSelect("Dashboard")} aria-label="Student Panel home">
          <span className="ss-logo">SP</span>
          <span className="ss-brand-text">
            <strong>Student Panel</strong>
            <span>Learner workspace</span>
          </span>
        </button>
        {!narrow && (
          <button type="button" className="ss-toggle" onClick={onToggle} aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} title={rail ? "Expand sidebar" : "Collapse sidebar"}>
            <Svg size={15}>{ICONS.toggle}</Svg>
          </button>
        )}
      </div>

      <button type="button" className="ss-profile" onClick={() => onSelect("Settings")} data-tip={`${name} · Level ${lvl.level}`} aria-label={`${name}, level ${lvl.level}. Open settings`}>
        <span className="ss-avatar">{initials}<span className="ss-avatar-lvl">{lvl.level}</span></span>
        <span className="ss-profile-text">
          <strong>{name}</strong>
          <span>Lvl {lvl.level} · {lvl.title}</span>
          <span className="ss-xp"><span style={{ width: `${lvl.progressPercent}%` }} /></span>
        </span>
      </button>

      <nav className="ss-nav">
        {GROUPS.map((g) => (
          <div key={g.label} className="ss-group">
            <span className="ss-group-label">{g.label}</span>
            <ul>{g.items.map(navItem)}</ul>
          </div>
        ))}
      </nav>

      <div className="ss-foot">
        <ul>{navItem({ key: "Settings", label: "Settings", color: "#64748B" })}</ul>
      </div>
    </aside>
  );
}
