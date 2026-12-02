import React, { useEffect, useState } from "react";
import "./StudentPanel.css";

import StudentHeaderBanner from "./StudentHeaderBanner";
import StudentProjects from "./StudentProjects";
import StudentCatalog from "./StudentCatalog";
import StudentSubmissions from "./StudentSubmissions";
import StudentLeaderboard from "./StudentLeaderboard";
import StudentReports from "./StudentReports";
import StudentAwards from "./StudentAwards";
import StudentProfile from "./StudentProfile";

const STORAGE_KEY = "ai_innovation_student_workspace_v1";

const INITIAL_CATALOG = [
  {
    id: "cmp-101",
    title: "Autonomous Logistics & Supply Chain Route Optimizer",
    type: "Company Track",
    source: "company",
    domain: "AI & Logistics",
    difficulty: "Intermediate",
    xp: "+500 XP",
    xpValue: 500,
    dueDate: "2026-12-15",
    desc: "Company challenge to reduce urban fleet fuel consumption using predictive ML routing.",
    sponsor: "EcoTech Solutions • Company Request"
  },
  {
    id: "cmp-102",
    title: "Real-Time Phishing & Fraud Triage Assistant",
    type: "Company Track",
    source: "company",
    domain: "Cybersecurity & FinTech",
    difficulty: "Advanced",
    xp: "+600 XP",
    xpValue: 600,
    dueDate: "2026-12-20",
    desc: "Company-posted challenge to flag suspicious payment prompts and summarize risk signals.",
    sponsor: "FinGuard Labs • Company Request"
  },
  {
    id: "cmp-103",
    title: "Smart Inventory Restock Alert Dashboard",
    type: "Company Track",
    source: "company",
    domain: "Full-Stack & Data",
    difficulty: "Beginner",
    xp: "+350 XP",
    xpValue: 350,
    dueDate: "2026-12-12",
    desc: "Company request to visualize low-stock alerts and reorder thresholds for retail managers.",
    sponsor: "RetailPulse • Company Request"
  },
  {
    id: "inst-201",
    title: "Smart Campus Waste Tracking System",
    type: "Institution",
    source: "institution",
    domain: "Sustainability & IoT",
    difficulty: "Beginner",
    xp: "+300 XP",
    xpValue: 300,
    dueDate: "2026-12-10",
    desc: "Institution-assigned task to optimize waste segregation and recycling tracking across school zones.",
    sponsor: "Sunrise Public School • Grade 8–10"
  },
  {
    id: "inst-202",
    title: "AI-Powered Automated Attendance",
    type: "Institution",
    source: "institution",
    domain: "AI & EdTech",
    difficulty: "Intermediate",
    xp: "+350 XP",
    xpValue: 350,
    dueDate: "2026-12-18",
    desc: "Facial recognition integration for seamless morning homeroom logging.",
    sponsor: "Sunrise Public School • Grade 9–12"
  },
  {
    id: "st-301",
    title: "Personal Eco-Footprint Tracker",
    type: "Startup Idea",
    source: "startup",
    domain: "Sustainability & Consumer",
    difficulty: "Beginner",
    xp: "+450 XP",
    xpValue: 450,
    dueDate: "2026-12-22",
    desc: "Build your own indie startup concept tracking daily personal carbon metrics.",
    sponsor: "Self-Driven • Open Level"
  }
];

const INITIAL_PROJECTS = [
  {
    id: "proj-1",
    challengeId: "inst-201",
    challengeTitle: "Smart Campus Waste Tracking System",
    sponsor: "Sunrise Public School",
    domain: "Sustainability & IoT",
    difficulty: "Beginner",
    target_type: "Institution",
    due_at: "2026-12-10",
    status: "active",
    currentPhaseIndex: 2,
    xpEarned: 450,
    aiScore: 88,
    phaseNotes: {
      Canvas: "Mapped campus bin overflow hotspots across cafeteria and labs.",
      Ideate: "Designed color-coded bin check-ins + weekly leaderboard.",
      Evaluation: "Validated sensor/manual logging fallback for low-connectivity zones.",
      Submission: ""
    }
  },
  {
    id: "proj-2",
    challengeId: "st-301",
    challengeTitle: "Personal Eco-Footprint Tracker",
    sponsor: "Self-Driven",
    domain: "Sustainability & Consumer",
    difficulty: "Beginner",
    target_type: "Startup Idea",
    due_at: "2026-12-22",
    status: "shortlisted",
    currentPhaseIndex: 3,
    xpEarned: 600,
    aiScore: 94,
    phaseNotes: {
      Canvas: "Students want quick daily habit tracking without complex spreadsheets.",
      Ideate: "Daily 30-second commute & energy log with weekly streaks.",
      Evaluation: "Tested onboarding flow with 8 peers; clear value prop.",
      Submission: "Pitch deck draft and interactive prototype ready."
    }
  }
];

const INITIAL_COMPANY_INVITES = [
  {
    id: "inv-1",
    challengeId: "cmp-103",
    companyName: "RetailPulse",
    title: "Smart Inventory Restock Alert Dashboard",
    domain: "Full-Stack & Data",
    difficulty: "Beginner",
    xp: "+350 XP",
    xpValue: 350,
    message: "RetailPulse invited you to tackle their low-stock alert dashboard sprint.",
    sentAt: "Today"
  },
  {
    id: "inv-2",
    challengeId: "cmp-101",
    companyName: "EcoTech Solutions",
    title: "Autonomous Logistics & Supply Chain Route Optimizer",
    domain: "AI & Logistics",
    difficulty: "Intermediate",
    xp: "+500 XP",
    xpValue: 500,
    message: "EcoTech Solutions sent a challenge request for your cohort.",
    sentAt: "Yesterday"
  }
];

const INITIAL_UPDATES = [
  {
    id: "upd-1",
    text: "EcoTech Solutions sent a new company challenge request: Autonomous Logistics & Supply Chain Route Optimizer.",
    tag: "Company Request",
    time: "Yesterday"
  },
  {
    id: "upd-2",
    text: "Active affiliation verified for Sunrise Public School (Code: SUNRISE-2026).",
    tag: "Affiliation",
    time: "2d ago"
  }
];

const INITIAL_PROFILE = {
  name: "Sandra",
  email: "sandra.student@sunrise.edu",
  cohort: "Grade 10 - Science & AI Cohort",
  institution: "Sunrise Public School",
  sponsorTrack: "EcoTech Solutions Track",
  joinCode: "SUNRISE-2026",
  reminderDays: 3,
  notifications: true,
  aiHints: true,
  affiliations: [
    {
      id: "aff-1",
      name: "Sunrise Public School",
      roleLabel: "Verified Institution",
      badge: "Verified ✓",
      type: "institution"
    },
    {
      id: "aff-2",
      name: "EcoTech Solutions Track",
      roleLabel: "Corporate Track",
      badge: "Enrolled 🚀",
      type: "company"
    }
  ]
};

function matchesTrack(project, track) {
  if (!track || track === "all") return true;
  const t = String(track).toLowerCase();
  const targetType = String(project.target_type || "").toLowerCase();
  const sponsor = String(project.sponsor || "").toLowerCase();

  if (t.includes("school") || t.includes("inst")) {
    return targetType.includes("institution") || sponsor.includes("school");
  }
  if (t.includes("comp") || t.includes("corp")) {
    return (
      targetType.includes("company") ||
      sponsor.includes("solutions") ||
      sponsor.includes("labs") ||
      sponsor.includes("pulse") ||
      sponsor.includes("company")
    );
  }
  if (t.includes("start") || t.includes("pers")) {
    return (
      targetType.includes("startup") ||
      targetType.includes("personal") ||
      sponsor.includes("self-driven")
    );
  }
  return true;
}

export default function StudentPanel() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [selectedMetric, setSelectedMetric] = useState("completion");
  const [selectedTrackFilter, setSelectedTrackFilter] = useState("all");
  const [activeWorkspaceProjectId, setActiveWorkspaceProjectId] = useState(null);

  const [workspaceState, setWorkspaceState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          catalog: parsed.catalog?.length ? parsed.catalog : INITIAL_CATALOG,
          projects: parsed.projects?.length ? parsed.projects : INITIAL_PROJECTS,
          companyInvites: Array.isArray(parsed.companyInvites)
            ? parsed.companyInvites
            : INITIAL_COMPANY_INVITES,
          updates: Array.isArray(parsed.updates) ? parsed.updates : INITIAL_UPDATES,
          profile: parsed.profile ? { ...INITIAL_PROFILE, ...parsed.profile } : INITIAL_PROFILE
        };
      }
    } catch {
      // fallback to initial state
    }
    return {
      catalog: INITIAL_CATALOG,
      projects: INITIAL_PROJECTS,
      companyInvites: INITIAL_COMPANY_INVITES,
      updates: INITIAL_UPDATES,
      profile: INITIAL_PROFILE
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaceState));
    } catch {
      // ignore storage errors
    }
  }, [workspaceState]);

  const appendUpdate = (text, tag = "Update") => {
    setWorkspaceState((prev) => ({
      ...prev,
      updates: [
        { id: `upd-${Date.now()}`, text, tag, time: "Just now" },
        ...(prev.updates || [])
      ].slice(0, 8)
    }));
  };

  const handleEnrollChallenge = (challenge) => {
    const existing = workspaceState.projects.find(
      (p) => String(p.challengeId) === String(challenge.id)
    );
    if (existing) return existing;

    const newProject = {
      id: `proj-${Date.now()}`,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      sponsor: challenge.sponsor,
      domain: challenge.domain || "General",
      difficulty: challenge.difficulty || "Beginner",
      target_type: challenge.type,
      due_at: challenge.dueDate || "2026-12-20",
      status: "active",
      currentPhaseIndex: 0,
      xpEarned: challenge.xpValue || 250,
      aiScore: 80,
      phaseNotes: {
        Canvas: "",
        Ideate: "",
        Evaluation: "",
        Submission: ""
      }
    };

    setWorkspaceState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects]
    }));

    return newProject;
  };

  const handleAcceptCompanyInvite = (invite) => {
    const catalogMatch = workspaceState.catalog.find(
      (c) => String(c.id) === String(invite.challengeId)
    );

    const challengeObj = catalogMatch || {
      id: invite.challengeId || `cmp-${Date.now()}`,
      title: invite.title,
      type: "Company Track",
      source: "company",
      domain: invite.domain || "AI & Innovation",
      difficulty: invite.difficulty || "Intermediate",
      xp: invite.xp || "+400 XP",
      xpValue: invite.xpValue || 400,
      dueDate: "2026-12-20",
      desc: invite.message,
      sponsor: `${invite.companyName} • Company Request`
    };

    const enrolled = handleEnrollChallenge(challengeObj);

    setWorkspaceState((prev) => ({
      ...prev,
      companyInvites: prev.companyInvites.filter((i) => i.id !== invite.id),
      updates: [
        {
          id: `upd-${Date.now()}`,
          text: `Accepted company invite from ${invite.companyName}: "${invite.title}". Started Phase 1: Canvas.`,
          tag: "Accepted",
          time: "Just now"
        },
        ...(prev.updates || [])
      ].slice(0, 8)
    }));

    setActiveWorkspaceProjectId(enrolled.id);
    setActiveTab("Projects");
  };

  const handleDeclineCompanyInvite = (invite) => {
    setWorkspaceState((prev) => ({
      ...prev,
      companyInvites: prev.companyInvites.filter((i) => i.id !== invite.id),
      updates: [
        {
          id: `upd-${Date.now()}`,
          text: `Declined company request from ${invite.companyName} (${invite.title}).`,
          tag: "Request",
          time: "Just now"
        },
        ...(prev.updates || [])
      ].slice(0, 8)
    }));
  };

  const handleCreateStartupIdea = (newCatalogItem) => {
    setWorkspaceState((prev) => ({
      ...prev,
      catalog: [newCatalogItem, ...prev.catalog]
    }));
    const createdProject = handleEnrollChallenge(newCatalogItem);
    appendUpdate(`Created startup idea "${newCatalogItem.title}" and started Phase 1: Canvas.`, "Startup");
    setActiveWorkspaceProjectId(createdProject.id);
    setActiveTab("Projects");
  };

  const handleOpenWorkspaceProject = (projectId) => {
    setActiveWorkspaceProjectId(projectId);
    setActiveTab("Projects");
  };

  const handleUpdateProjectPhase = (projectId, nextPhaseIndex, overrideStatus = null) => {
    setWorkspaceState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (String(p.id) !== String(projectId)) return p;
        const clamped = Math.max(0, Math.min(nextPhaseIndex, 3));
        const gainedXp = clamped > (p.currentPhaseIndex ?? 0) ? 100 : 0;
        return {
          ...p,
          currentPhaseIndex: clamped,
          xpEarned: (p.xpEarned || 0) + gainedXp,
          status: overrideStatus || p.status
        };
      })
    }));
  };

  const handleSavePhaseNote = (projectId, phaseKey, noteText) => {
    setWorkspaceState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (String(p.id) !== String(projectId)) return p;
        return {
          ...p,
          phaseNotes: {
            ...(p.phaseNotes || {}),
            [phaseKey]: noteText
          }
        };
      })
    }));
  };

  const handleSaveProfile = (updatedProfile) => {
    setWorkspaceState((prev) => ({
      ...prev,
      profile: updatedProfile
    }));
    appendUpdate(`Updated profile details for ${updatedProfile.name}.`, "Profile");
  };

  const handleRedeemJoinCode = (updatedProfile, updateSummary) => {
    setWorkspaceState((prev) => ({
      ...prev,
      profile: updatedProfile
    }));
    if (updateSummary) {
      appendUpdate(updateSummary, "Join Code");
    }
  };

  const filteredProjects = workspaceState.projects.filter((p) =>
    matchesTrack(p, selectedTrackFilter)
  );

  const totalXp = filteredProjects.reduce((sum, p) => sum + (p.xpEarned || 0), 400);
  const activeWorkspacesCount = filteredProjects.filter((p) => p.status === "active").length;
  const avgCompletion = filteredProjects.length
    ? Math.round(
        filteredProjects.reduce(
          (sum, p) => sum + (((p.currentPhaseIndex ?? 0) + 1) / 4) * 100,
          0
        ) / filteredProjects.length
      )
    : 85;
  const avgAiScore = filteredProjects.length
    ? Math.round(
        filteredProjects.reduce((sum, p) => sum + (p.aiScore || 85), 0) /
          filteredProjects.length
      )
    : 88;

  const dashboardTracks = filteredProjects.map((p) => {
    const pct = Math.round((((p.currentPhaseIndex ?? 0) + 1) / 4) * 100);
    return {
      id: p.id,
      name: p.challengeTitle,
      sponsor: p.sponsor,
      completion: pct,
      xp: p.xpEarned,
      statusTag: p.status === "shortlisted" ? "Shortlisted" : pct >= 75 ? "Top" : "Active"
    };
  });

  return (
    <div className="company-layout" style={{ "--primary-color": "#7c3aed" }}>
      {/* 1. SIDEBAR */}
      <aside className={`company-sidebar ${sidebarCollapsed ? "collapsed" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand" onClick={() => setActiveTab("Dashboard")}>
            <div className="sidebar-logo" style={{ background: "#7c3aed", color: "#fff" }}>SP</div>
            {!sidebarCollapsed && (
              <div className="sidebar-title">
                <h2>Student Panel</h2>
                <span>Learner Workspace</span>
              </div>
            )}
          </div>
          <button
            className="sidebar-toggle-btn"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title="Toggle sidebar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <path d="M9 3v18" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-menu">
          <div>
            {!sidebarCollapsed && <span className="menu-group-title">Overview</span>}
            <ul className="menu-items">
              <li className={`menu-item ${activeTab === "Dashboard" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Dashboard")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  {!sidebarCollapsed && "Dashboard"}
                </button>
              </li>
            </ul>
          </div>

          <div>
            {!sidebarCollapsed && <span className="menu-group-title">Workspace</span>}
            <ul className="menu-items">
              <li className={`menu-item ${activeTab === "Projects" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Projects")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" />
                  </svg>
                  {!sidebarCollapsed && "My Projects & Challenges"}
                </button>
              </li>
              <li className={`menu-item ${activeTab === "Catalog" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Catalog")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </svg>
                  {!sidebarCollapsed && "Challenge Catalog"}
                </button>
              </li>
              <li className={`menu-item ${activeTab === "Submissions" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Submissions")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" x2="8" y1="13" y2="13" /><line x1="16" x2="8" y1="17" y2="17" /><polyline points="10 9 9 9 8 9" />
                  </svg>
                  {!sidebarCollapsed && "Submissions & Feedback"}
                </button>
              </li>
            </ul>
          </div>

          <div>
            {!sidebarCollapsed && <span className="menu-group-title">Insights</span>}
            <ul className="menu-items">
              <li className={`menu-item ${activeTab === "Leaderboard" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Leaderboard")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1h10v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34c3-.57 5-2.88 5-6.66H4c0 3.78 2 6.09 5 6.66Z" />
                  </svg>
                  {!sidebarCollapsed && "Leaderboard"}
                </button>
              </li>
              <li className={`menu-item ${activeTab === "Reports" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Reports")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" x2="18" y1="20" y2="10" /><line x1="12" x2="12" y1="20" y2="4" /><line x1="6" x2="6" y1="20" y2="14" />
                  </svg>
                  {!sidebarCollapsed && "Reports"}
                </button>
              </li>
              <li className={`menu-item ${activeTab === "Awards" ? "active" : ""}`}>
                <button onClick={() => setActiveTab("Awards")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                  </svg>
                  {!sidebarCollapsed && "Awards"}
                </button>
              </li>
            </ul>
          </div>
        </nav>

        <div className="sidebar-footer">
          <ul className="menu-items">
            <li className={`menu-item ${activeTab === "Settings" ? "active" : ""}`}>
              <button onClick={() => setActiveTab("Settings")}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2.5 2.5 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2.5 2.5 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2.5 2.5 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2.5 2.5 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" />
                </svg>
                {!sidebarCollapsed && "Settings"}
              </button>
            </li>
          </ul>
        </div>
      </aside>

      {/* 2. MAIN VIEW */}
      <main className="company-main">
        {activeTab === "Projects" && (
          <StudentProjects
            projects={workspaceState.projects}
            activeWorkspaceProjectId={activeWorkspaceProjectId}
            onClearActiveWorkspaceProject={() => setActiveWorkspaceProjectId(null)}
            onUpdateProjectPhase={handleUpdateProjectPhase}
            onSavePhaseNote={handleSavePhaseNote}
          />
        )}
        {activeTab === "Catalog" && (
          <StudentCatalog
            catalogItems={workspaceState.catalog}
            enrolledProjects={workspaceState.projects}
            onEnrollChallenge={handleEnrollChallenge}
            onCreateStartupIdea={handleCreateStartupIdea}
            onOpenWorkspaceProject={handleOpenWorkspaceProject}
          />
        )}
        {activeTab === "Submissions" && <StudentSubmissions />}
        {activeTab === "Leaderboard" && <StudentLeaderboard />}
        {activeTab === "Reports" && <StudentReports />}
        {activeTab === "Awards" && <StudentAwards />}
        {activeTab === "Settings" && (
          <StudentProfile
            profileData={workspaceState.profile}
            onSaveProfile={handleSaveProfile}
            onRedeemJoinCode={handleRedeemJoinCode}
          />
        )}

        {activeTab === "Dashboard" && (
          <>
            <StudentHeaderBanner
              title={workspaceState.profile?.name || "Sandra"}
              subtitle="Student Innovation Workspace • Track active challenges, company requests, affiliation updates, and milestone submissions."
              track={selectedTrackFilter}
              onTrackChange={setSelectedTrackFilter}
              onExploreCatalog={() => setActiveTab("Catalog")}
            />

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-top">
                  <span className="stat-label">Total XP earned</span>
                  <div className="stat-tile blue">⚡</div>
                </div>
                <div className="stat-value">{totalXp} XP</div>
                <div className="stat-footnote">
                  <span className="dot-indicator green" /> +320 XP this week
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span className="stat-label">Active workspaces</span>
                  <div className="stat-tile yellow">🚀</div>
                </div>
                <div className="stat-value">{activeWorkspacesCount}</div>
                <div className="stat-footnote">{filteredProjects.length} total enrolled</div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span className="stat-label">Completion rate</span>
                  <div className="stat-tile green">✅</div>
                </div>
                <div className="stat-value">{avgCompletion}%</div>
                <div className="stat-footnote">Across 4-phase milestones</div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <span className="stat-label">Avg AI score</span>
                  <div className="stat-tile star">★</div>
                </div>
                <div className="stat-value">{avgAiScore}<span>/100</span></div>
                <div className="stat-footnote">Across evaluated milestones</div>
              </div>
            </section>

            {/* TWO INDEPENDENT STACKED COLUMNS */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "24px",
                alignItems: "flex-start",
                marginTop: "20px"
              }}
            >
              {/* LEFT COLUMN: COMPANY REQUESTS -> ACTIVE CHALLENGES & PROJECTS */}
              <div
                style={{
                  flex: "1 1 420px",
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "24px"
                }}
              >
                <section className="dashboard-panel">
                  <div className="panel-header-row">
                    <div>
                      <h3 className="panel-heading">Incoming company requests & invites</h3>
                      <p className="panel-subtext">
                        Accept a company request to start at Phase 1: Canvas in My Projects.
                      </p>
                    </div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        background: "#f3e8ff",
                        color: "#7c3aed",
                        padding: "4px 10px",
                        borderRadius: "10px"
                      }}
                    >
                      {workspaceState.companyInvites?.length || 0} pending
                    </span>
                  </div>

                  {(workspaceState.companyInvites || []).length === 0 ? (
                    <p style={{ fontSize: "13px", color: "#64748b", margin: "12px 0 0 0" }}>
                      No pending company requests right now. Check{" "}
                      <button
                        onClick={() => setActiveTab("Catalog")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#7c3aed",
                          fontWeight: 700,
                          cursor: "pointer",
                          padding: 0
                        }}
                      >
                        Challenge Catalog
                      </button>{" "}
                      or redeem a join code in{" "}
                      <button
                        onClick={() => setActiveTab("Settings")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#7c3aed",
                          fontWeight: 700,
                          cursor: "pointer",
                          padding: 0
                        }}
                      >
                        Settings
                      </button>
                      .
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
                      {workspaceState.companyInvites.map((inv) => (
                        <div
                          key={inv.id}
                          style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "12px",
                            padding: "14px",
                            background: "#f8fafc"
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "12px", fontWeight: 800, color: "#5b21b6" }}>
                              {inv.companyName} • {inv.domain}
                            </span>
                            <span style={{ fontSize: "12px", fontWeight: 700, color: "#16a34a" }}>
                              {inv.xp} • {inv.difficulty}
                            </span>
                          </div>
                          <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                            {inv.title}
                          </div>
                          <p style={{ fontSize: "12.5px", color: "#475569", margin: "6px 0 12px 0" }}>
                            {inv.message}
                          </p>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              onClick={() => handleAcceptCompanyInvite(inv)}
                              style={{
                                padding: "7px 14px",
                                borderRadius: "8px",
                                border: "none",
                                background: "#7c3aed",
                                color: "#fff",
                                fontWeight: 700,
                                fontSize: "12px",
                                cursor: "pointer"
                              }}
                            >
                              Accept & Start Canvas →
                            </button>
                            <button
                              onClick={() => handleDeclineCompanyInvite(inv)}
                              style={{
                                padding: "7px 12px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                background: "#fff",
                                color: "#475569",
                                fontWeight: 700,
                                fontSize: "12px",
                                cursor: "pointer"
                              }}
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="dashboard-panel">
                  <div className="panel-header-row">
                    <div>
                      <h3 className="panel-heading">Active challenges & projects</h3>
                      <p className="panel-subtext">Click any row to jump into the 4-phase workspace.</p>
                    </div>
                    <div className="metric-toggles">
                      {["completion", "xp"].map((m) => (
                        <button
                          key={m}
                          className={`metric-toggle-btn ${selectedMetric === m ? "active" : ""}`}
                          onClick={() => setSelectedMetric(m)}
                        >
                          {m === "completion" ? "Completion" : "Total XP"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="summary-bar">
                    <span className="summary-title">All active tracks</span>
                    <span className="summary-pill">
                      {activeWorkspacesCount} active • {avgCompletion}% avg completion • avg score {avgAiScore}
                    </span>
                  </div>

                  <table className="perf-table-clean">
                    <thead>
                      <tr>
                        <th>Project Title</th>
                        <th>Sponsor</th>
                        <th>Progress</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardTracks.map((trk) => (
                        <tr
                          key={trk.id}
                          style={{ cursor: "pointer" }}
                          onClick={() => handleOpenWorkspaceProject(trk.id)}
                        >
                          <td>
                            <div className="dept-name-cell">
                              {trk.name}
                              {trk.statusTag === "Top" && (
                                <span className="tag-badge top" style={{ background: "#f3e8ff", color: "#7c3aed" }}>
                                  Top
                                </span>
                              )}
                              {trk.statusTag === "Shortlisted" && (
                                <span className="tag-badge needs-help" style={{ background: "#f0fdf4", color: "#16a34a" }}>
                                  Shortlisted
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>{trk.sponsor}</span>
                          </td>
                          <td>
                            <div className="dist-bar-track">
                              <div
                                className="dist-bar-fill"
                                style={{ width: `${trk.completion}%`, background: "#7c3aed" }}
                              />
                            </div>
                          </td>
                          <td style={{ fontWeight: 700, color: "var(--theme-navy)" }}>
                            {selectedMetric === "xp" ? `${trk.xp} XP` : `${trk.completion}%`}
                          </td>
                          <td style={{ color: "var(--text-muted)", fontSize: "16px", fontWeight: 700 }}>›</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              {/* RIGHT COLUMN: UPDATES & JOIN-CODE ACTIVITY */}
              <div
                style={{
                  flex: "1 1 420px",
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "24px"
                }}
              >
                <section className="dashboard-panel">
                  <div className="panel-header-row">
                    <div>
                      <h3 className="panel-heading">Updates & join-code activity</h3>
                      <p className="panel-subtext">
                        Synced from Settings join codes, affiliations, and request actions.
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("Settings")}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "1px solid #ddd6fe",
                        background: "#f3e8ff",
                        color: "#6b21a8",
                        fontWeight: 700,
                        fontSize: "12px",
                        cursor: "pointer"
                      }}
                    >
                      + Join Code
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
                    {(workspaceState.updates || []).map((upd) => (
                      <div
                        key={upd.id}
                        style={{
                          padding: "12px",
                          borderRadius: "10px",
                          border: "1px solid #f1f5f9",
                          background: "#fff",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "12px"
                        }}
                      >
                        <div>
                          <span
                            style={{
                              fontSize: "10.5px",
                              fontWeight: 700,
                              background: "#f1f5f9",
                              color: "#475569",
                              padding: "2px 7px",
                              borderRadius: "6px",
                              marginRight: "8px"
                            }}
                          >
                            {upd.tag}
                          </span>
                          <span style={{ fontSize: "13px", color: "#0f172a", fontWeight: 500 }}>
                            {upd.text}
                          </span>
                        </div>
                        <span style={{ fontSize: "11px", color: "#94a3b8", whiteSpace: "nowrap" }}>
                          {upd.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}