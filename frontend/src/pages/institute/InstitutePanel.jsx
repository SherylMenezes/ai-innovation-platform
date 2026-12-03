import { Suspense, lazy, useEffect, useRef, useState } from "react";
import InstituteDashboard from "./InstituteDashboard";
import Icon from "./InstituteIcons";
import InviteDialog from "./InviteDialog";
import StudentsPage from "./StudentsPage";
import useOrgIdentity, { orgInitials } from "../../hooks/useOrgIdentity";
import "./InstitutePanel.css";

// Sidebar sections with their own page (Dashboard and Students are rendered separately).
// Loaded on first visit so the rest of the app doesn't download them.
const PAGES = {
  groups: lazy(() => import("./GroupsPage")),
  assignments: lazy(() => import("./AssignmentsPage")),
  challenges: lazy(() => import("./ChallengesPage")),
  leaderboard: lazy(() => import("./LeaderboardPage")),
  reports: lazy(() => import("./ReportsPage")),
  awards: lazy(() => import("./AwardsPage")),
};

const NAV_GROUPS = [
  { label: "Overview", items: [{ key: "dashboard", label: "Dashboard" }] },
  {
    label: "Manage",
    items: [
      { key: "students", label: "Students" },
      { key: "groups", label: "Groups" },
      { key: "assignments", label: "Assignments" },
      { key: "challenges", label: "Challenges" },
    ],
  },
  {
    label: "Insights",
    items: [
      { key: "leaderboard", label: "Leaderboard" },
      { key: "reports", label: "Reports" },
      { key: "awards", label: "Awards" },
    ],
  },
];

const SETTINGS = { key: "settings", label: "Settings" };
const SECTIONS = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS];

// Matches the mobile breakpoint in InstitutePanel.css.
const MOBILE_QUERY = "(max-width: 860px)";
const SECTION_KEY = "institute.section";
const COLLAPSED_KEY = "institute.sidebarCollapsed";

// Storage can throw in private windows or when site data is blocked.
function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not critical: the panel just won't remember this next time.
  }
}

function LazyPage({ name }) {
  const Page = PAGES[name];
  return <Page />;
}

function ComingSoon({ label, onBack }) {
  return (
    <div className="inst-card inst-coming">
      <h1 className="inst-title">{label}</h1>
      <p className="inst-subtitle">This page is being built. Head back to the dashboard for now.</p>
      <button type="button" className="inst-btn inst-btn--outline" onClick={onBack}>
        Back to dashboard
      </button>
    </div>
  );
}

// Settings isn't built yet; signed-in institutes at least see their account.
function AccountDetails({ identity, onBack }) {
  const rows = [
    ["Institution", identity.orgName],
    ["Contact person", identity.contactName],
    ["Email", identity.contactEmail],
    ["Website", identity.website],
    ["Status", identity.orgStatus && identity.orgStatus[0].toUpperCase() + identity.orgStatus.slice(1)],
    ["Member since", identity.memberSince && new Date(identity.memberSince).toLocaleDateString()],
  ];
  return (
    <div className="inst-card inst-coming">
      <h1 className="inst-title">Settings</h1>
      <p className="inst-subtitle">Your institution's account. More settings are on the way.</p>
      <dl className="inst-account">
        {rows.map(([label, value]) => (
          <div key={label} className="inst-account-row">
            <dt>{label}</dt>
            <dd>
              {label === "Website" && value
                ? <a href={value} target="_blank" rel="noreferrer noopener">{value}</a>
                : value || "—"}
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" className="inst-btn inst-btn--outline" onClick={onBack}>
        Back to dashboard
      </button>
    </div>
  );
}

export default function InstitutePanel({ onLogout }) {
  const identity = useOrgIdentity();
  const { isLive, orgName, contactName } = identity;
  const [section, setSection] = useState(() => {
    const saved = readStored(SECTION_KEY);
    return SECTIONS.some((s) => s.key === saved) ? saved : "dashboard";
  });
  const [collapsed, setCollapsed] = useState(() => readStored(COLLAPSED_KEY) === "true");
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [invite, setInvite] = useState({ code: "", groups: [] });
  const dialogRef = useRef(null);
  const panelRef = useRef(null);
  const sidebarRef = useRef(null);

  useEffect(() => writeStored(SECTION_KEY, section), [section]);
  useEffect(() => writeStored(COLLAPSED_KEY, String(collapsed)), [collapsed]);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => {
      setIsMobile(e.matches);
      setMobileOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // On mobile, a tap outside the open sidebar or Escape closes it.
  useEffect(() => {
    if (!mobileOpen) return;
    const onPointerDown = (e) => {
      if (!sidebarRef.current?.contains(e.target)) setMobileOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  // Inside the app, keep the full-height sidebar below the app's sticky top bar.
  useEffect(() => {
    const bar = document.querySelector(".app-page-tabs");
    if (!bar) return;
    const update = () => panelRef.current?.style.setProperty("--inst-top", `${bar.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  const isRail = isMobile ? !mobileOpen : collapsed;

  const toggleSidebar = () => {
    if (isMobile) setMobileOpen((open) => !open);
    else setCollapsed((c) => !c);
  };

  const goTo = (key) => {
    setSection(key);
    setMobileOpen(false);
  };

  const showInvite = (code, groups) => {
    setInvite({ code: code ?? "", groups: groups ?? [] });
    dialogRef.current?.showModal();
  };

  const current = SECTIONS.find((s) => s.key === section);

  const navItem = (s) => (
    <button
      key={s.key}
      type="button"
      className={`inst-nav-item${s.key === section ? " is-active" : ""}`}
      aria-current={s.key === section ? "page" : undefined}
      title={isRail ? s.label : undefined}
      onClick={() => goTo(s.key)}
    >
      <Icon name={s.key} size={18} />
      {s.label}
    </button>
  );

  const panelClass = [
    "inst-panel",
    isRail && "is-rail",
    isMobile && mobileOpen && "is-mobile-open",
  ].filter(Boolean).join(" ");

  return (
    <div ref={panelRef} className={panelClass}>
      <nav ref={sidebarRef} className="inst-sidebar" aria-label="Institute panel">
        <div
          className="inst-sidebar-brand"
          role="button"
          tabIndex={0}
          aria-expanded={!isRail}
          title={isRail ? "Open sidebar" : "Close sidebar"}
          onClick={toggleSidebar}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleSidebar();
            }
          }}
        >
          <span className="inst-sidebar-logo" aria-hidden="true">
            {isLive ? orgInitials(orgName, "IP") : "IP"}
          </span>
          <div>
            <span className="inst-sidebar-title" title={isLive ? orgName : undefined}>
              {isLive ? orgName : "Institute Panel"}
            </span>
            <span className="inst-sidebar-sub">{isLive && contactName ? contactName : "Admin workspace"}</span>
          </div>
        </div>

        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="inst-nav-group">
            <span className="inst-nav-heading">{group.label}</span>
            {group.items.map(navItem)}
          </div>
        ))}

        <div className="inst-nav-footer">
          {navItem(SETTINGS)}
          {onLogout && (
            <button
              type="button"
              className="inst-nav-item"
              title={isRail ? "Log out" : undefined}
              onClick={onLogout}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
              Log out
            </button>
          )}
        </div>
      </nav>

      <main className="inst-main">
        {section === "dashboard" ? (
          <InstituteDashboard onNavigate={goTo} onShowInvite={showInvite} />
        ) : section === "students" ? (
          <StudentsPage />
        ) : PAGES[section] ? (
          <Suspense fallback={<div className="inst-skeleton" style={{ height: 240 }} aria-label="Loading" />}>
            <LazyPage name={section} />
          </Suspense>
        ) : (
          section === "settings" && isLive ? (
            <AccountDetails identity={identity} onBack={() => goTo("dashboard")} />
          ) : (
            <ComingSoon label={current.label} onBack={() => goTo("dashboard")} />
          )
        )}
      </main>

      <InviteDialog ref={dialogRef} baseCode={invite.code} groupOptions={invite.groups} />
    </div>
  );
}
