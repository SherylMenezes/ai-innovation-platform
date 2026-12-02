const STORAGE_KEY = "ai_innovation_student_workspace_v1";

// Mock challenges/requests originating from the company module + institution + startup ideas
export const INITIAL_CATALOG_CHALLENGES = [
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
    desc: "Company challenge from EcoTech Solutions to reduce urban delivery fuel burn and transit delays using smart routing heuristics.",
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
    desc: "Company-posted challenge to flag suspicious payment prompts and summarize risk signals for junior analysts.",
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
    desc: "Entry-friendly company request to visualize low-stock alerts and reorder thresholds for retail store managers.",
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
    desc: "Institution-assigned task to optimize waste segregation and recycling tracking across campus zones.",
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
    desc: "Smart attendance workflow for fast, reliable classroom check-ins and automated summary logs.",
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
    desc: "Indie startup concept tracking daily personal carbon habits and actionable green swaps.",
    sponsor: "Self-Driven • Open Level"
  }
];

export const FOUR_PHASES = [
  {
    phase: 1,
    key: "Canvas",
    title: "Phase 1: Problem Canvas",
    prompt: "Define the core problem, target users, root causes, and success criteria."
  },
  {
    phase: 2,
    key: "Ideate",
    title: "Phase 2: Ideate",
    prompt: "Brainstorm solution angles, workflows, and MVP features (e.g., SCAMPER / user flows)."
  },
  {
    phase: 3,
    key: "Evaluation",
    title: "Phase 3: Evaluation",
    prompt: "Test feasibility, edge cases, risks, and AI/mentor rubric alignment."
  },
  {
    phase: 4,
    key: "Submission",
    title: "Phase 4: Submit Project",
    prompt: "Package your demo link, summary notes, and final pitch for review."
  }
];

export const INITIAL_ENROLLED_PROJECTS = [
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
    currentPhaseIndex: 2, // 0=Canvas, 1=Ideate, 2=Evaluation, 3=Submission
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

export function loadWorkspaceState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        catalog: INITIAL_CATALOG_CHALLENGES,
        projects: INITIAL_ENROLLED_PROJECTS
      };
    }
    const parsed = JSON.parse(raw);
    return {
      catalog: Array.isArray(parsed.catalog) && parsed.catalog.length
        ? parsed.catalog
        : INITIAL_CATALOG_CHALLENGES,
      projects: Array.isArray(parsed.projects)
        ? parsed.projects
        : INITIAL_ENROLLED_PROJECTS
    };
  } catch {
    return {
      catalog: INITIAL_CATALOG_CHALLENGES,
      projects: INITIAL_ENROLLED_PROJECTS
    };
  }
}

export function saveWorkspaceState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/privacy errors in mock mode
  }
}

export function getPhaseLabel(phaseIndex) {
  const safeIdx = Math.max(0, Math.min(phaseIndex ?? 0, FOUR_PHASES.length - 1));
  const p = FOUR_PHASES[safeIdx];
  return `Phase ${p.phase}: ${p.key}`;
}