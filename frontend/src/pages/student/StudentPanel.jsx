import React, { useEffect, useState } from "react";
import "./StudentPanel.css";
import "./StudentTheme.css";

import StudentDashboard from "./StudentDashboard";
import StudentSidebar from "./StudentSidebar";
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


  return (
    <div className="company-layout sp-shell" style={{ "--primary-color": "#7c3aed" }}>
      {/* 1. SIDEBAR */}
      <StudentSidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
        profile={workspaceState.profile}
        totalXp={workspaceState.projects.reduce((sum, p) => sum + (p.xpEarned || 0), 400)}
        badges={{
          Dashboard: workspaceState.companyInvites?.length || 0,
          Projects: workspaceState.projects.filter((p) => p.status === "active").length
        }}
      />

      {/* 2. MAIN VIEW */}
      <main className="company-main">
        <div className="sp-page">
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
          <StudentDashboard
            profile={workspaceState.profile}
            projects={filteredProjects}
            invites={workspaceState.companyInvites || []}
            updates={workspaceState.updates || []}
            stats={{
              totalXp,
              active: activeWorkspacesCount,
              completion: avgCompletion,
              aiScore: avgAiScore
            }}
            track={selectedTrackFilter}
            onTrackChange={setSelectedTrackFilter}
            onNavigate={setActiveTab}
            onOpenProject={handleOpenWorkspaceProject}
            onAcceptInvite={handleAcceptCompanyInvite}
            onDeclineInvite={handleDeclineCompanyInvite}
          />
        )}
        </div>
      </main>
    </div>
  );
}