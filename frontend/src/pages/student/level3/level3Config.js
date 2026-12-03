// Static configuration for the standalone Level 3 (Evaluate) UI.
// `count(s) >= need` is each step's "Done when" rule; the backend should
// enforce the same rules before the challenge moves to Level 4.

export const XP_PER_STEP = 60;
export const XP_FOR_FINISH = 150;

// The six BRD evaluation parameters. Every score is 1–10 where 10 is best,
// so Complexity and Cost are phrased as "ease" and "affordability".
export const PARAMS = [
  { key: "feasibility", label: "Feasibility", icon: "wrench", color: "#2563EB", soft: "#E6EEFF", note: "Can your team build it?" },
  { key: "innovation", label: "Innovation index", icon: "spark", color: "#7C3AED", soft: "#F1EAFF", note: "Uses your Level 2 originality" },
  { key: "market", label: "Market size", icon: "users", color: "#0D9488", soft: "#DDF7F3", note: "How many people need it?" },
  { key: "complexity", label: "Complexity", icon: "layers", color: "#D97706", soft: "#FFF3DC", note: "10 = simple to build" },
  { key: "scalability", label: "Scalability", icon: "refresh", color: "#C026D3", soft: "#FBE8FF", note: "Can it grow easily?" },
  { key: "cost", label: "Cost implications", icon: "coins", color: "#E11D48", soft: "#FFE8EE", note: "10 = low cost" },
];

export const SWOT_BOXES = [
  { key: "strengths", label: "Strengths", prompt: "What makes it work?", color: "#16A34A", soft: "#E3F8EA" },
  { key: "weaknesses", label: "Weaknesses", prompt: "What could hold it back?", color: "#E11D48", soft: "#FFE8EE" },
  { key: "opportunities", label: "Opportunities", prompt: "What could help it grow?", color: "#2563EB", soft: "#E6EEFF" },
  { key: "threats", label: "Threats", prompt: "What outside risks exist?", color: "#D97706", soft: "#FFF3DC" },
];

export const SEVERITY = { High: 3, Medium: 2, Low: 1 };

// A SWOT point counts once it has text and, if AI-drafted, the student kept it.
export const countedPoints = (list) => list.filter((p) => p.text.trim() && (!p.ai || p.ok));

export const topRisks = (risks) =>
  [...risks].sort((a, b) => (SEVERITY[b.severity] || 0) - (SEVERITY[a.severity] || 0)).slice(0, 2);

export const scoreOf = (scores, key) => scores?.find((s) => s.key === key)?.score ?? 0;
export const overallOf = (scores) =>
  scores?.length ? Math.round((scores.reduce((sum, s) => sum + s.score, 0) / scores.length) * 10) : 0;

const avg = (...n) => n.reduce((a, b) => a + b, 0) / n.length;

export function matrixPosition(scores) {
  const impact = avg(scoreOf(scores, "market"), scoreOf(scores, "scalability"), scoreOf(scores, "innovation"));
  const value = avg(scoreOf(scores, "feasibility"), scoreOf(scores, "complexity"), scoreOf(scores, "cost"));
  const hiI = impact >= 5.5;
  const hiV = value >= 5.5;
  const quadrant = hiI && hiV
    ? { key: "quick", label: "Quick win", line: "High impact and good value for the effort — build this first.", color: "#16A34A" }
    : hiI
      ? { key: "bet", label: "Big bet", line: "High impact, but harder or costlier — plan it carefully.", color: "#7C3AED" }
      : hiV
        ? { key: "addon", label: "Easy add-on", line: "Easy and worthwhile, but the reach is limited.", color: "#2563EB" }
        : { key: "low", label: "Low priority", line: "Low impact for the effort — rethink or strengthen it.", color: "#E11D48" };
  return { impact: Math.round(impact * 10) / 10, value: Math.round(value * 10) / 10, quadrant };
}

const defineStep = (t) => ({
  ...t,
  isDone: (s) => t.count(s) >= t.need,
  progress: (s) => `${Math.min(t.count(s), t.need)}/${t.need} ${t.unit}`,
});

export const STEPS = [
  defineStep({
    key: "swot",
    name: "SWOT Analysis",
    tagline: "Know your idea's strengths and gaps.",
    icon: "grid",
    color: "#2563EB",
    soft: "#E6EEFF",
    doneWhen: "2+ points in every box",
    unit: "boxes",
    need: 4,
    count: (s) => SWOT_BOXES.filter((b) => countedPoints(s.swot[b.key]).length >= 2).length,
    hints: [
      "Strengths are inside your control; opportunities are outside.",
      "Be honest about weaknesses — judges trust it.",
      "Threats: what could stop students using it?",
    ],
  }),
  defineStep({
    key: "competitors",
    name: "Competitor Analysis",
    tagline: "See what exists — then stand out.",
    icon: "search",
    color: "#0D9488",
    soft: "#DDF7F3",
    doneWhen: "Note how you differ from 2",
    unit: "reviewed",
    need: 2,
    count: (s) => s.competitors.filter((c) => c.note.trim()).length,
    hints: [
      "Cheaper, simpler or more fun all count as different.",
      "Name one thing they do that you won't.",
      "Who would pick yours over theirs, and why?",
    ],
  }),
  defineStep({
    key: "scoring",
    name: "AI Scoring",
    tagline: "Six scores, backed by your evidence.",
    icon: "gauge",
    color: "#7C3AED",
    soft: "#F1EAFF",
    doneWhen: "Review all 6 scores",
    unit: "reviewed",
    need: 6,
    count: (s) => (s.scores || []).filter((x) => x.reviewed).length,
    hints: [
      "A low score is a to-do list, not a failure.",
      "Check the evidence chip — does it match your SWOT?",
      "Improve your SWOT and rescore if something feels off.",
    ],
  }),
  defineStep({
    key: "risks",
    name: "Risk & Feasibility",
    tagline: "Spot problems before they spot you.",
    icon: "shield",
    color: "#E11D48",
    soft: "#FFE8EE",
    doneWhen: "Add fixes to the top 2 risks",
    unit: "mitigated",
    need: 2,
    count: (s) => topRisks(s.risks).filter((r) => r.note.trim()).length,
    hints: [
      "Write a fix you could start this week.",
      "Shrink the scope to shrink the risk.",
      "Who could help you with this risk?",
    ],
  }),
  defineStep({
    key: "matrix",
    name: "Impact vs Value",
    tagline: "Where does your idea land?",
    icon: "target",
    color: "#D97706",
    soft: "#FFF3DC",
    doneWhen: "Confirm your idea's position",
    unit: "confirmed",
    need: 1,
    count: (s) => (s.matrixConfirmed ? 1 : 0),
    hints: [
      "Quick wins are great first builds.",
      "A big bet needs a smaller first version.",
      "Raising one weak score can move your quadrant.",
    ],
  }),
  defineStep({
    key: "decision",
    name: "Decision Matrix",
    tagline: "Keep your idea — or switch to a stronger one.",
    icon: "scale",
    color: "#C026D3",
    soft: "#FBE8FF",
    doneWhen: "Keep or switch your idea",
    unit: "decided",
    need: 1,
    count: (s) => (s.decision === "kept" ? 1 : 0),
    hints: [
      "Compare totals, but also which idea excites you.",
      "Switching means redoing steps 1–5 for the new idea.",
      "A close second can be merged in later.",
    ],
  }),
];

const emptySwot = () => ({ strengths: [], weaknesses: [], opportunities: [], threats: [] });

export const DEMO_LEVEL2 = {
  challengeId: "inst-201",
  challengeTitle: "Smart Campus Waste Tracking System",
  hmw: "How might we help students sort campus waste correctly without slowing down their lunch break?",
  chosenIdea: {
    title: "Colour-coded smart bins with a lunch-time leaderboard",
    description: "Bins with bright colour codes and a QR check-in; each class earns points for correct sorting, shown on a weekly leaderboard.",
    originality: 82,
    pathways: ["SCAMPER · Combine", "Reverse Thinking"],
  },
  originalityScore: 82,
  ideasShown: [
    { title: "Peer-led sorting buddies", description: "Student volunteers stand at bins for the first two weeks to coach classmates." },
    { title: "Plug-in sorting guide stickers", description: "QR stickers on every bin open a 5-second visual sorting guide." },
    { title: "Gamified canteen waste audit", description: "A monthly class challenge to cut mis-sorted waste, tracked with simple weigh-ins." },
  ],
};

// Fresh per-idea evaluation state (used at start and after switching ideas).
export function evaluationFor(idea) {
  return {
    idea,
    swot: emptySwot(),
    competitors: [],
    scores: null,
    risks: [],
    feasibility: null,
    matrixConfirmed: false,
    alternatives: null,
    decision: null,
  };
}

export function createInitialState(level2) {
  const chosen = level2.chosenIdea || DEMO_LEVEL2.chosenIdea;
  const originality = level2.originalityScore ?? chosen.originality ?? 70;
  const seen = new Set([chosen.title.trim().toLowerCase()]);
  const otherIdeas = (level2.ideasShown || [])
    .filter((i) => {
      const k = (i.title || "").trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 5)
    .map((i) => ({ title: i.title, description: i.description || "", originality: i.originality ?? null }));

  return {
    hmw: level2.hmw || DEMO_LEVEL2.hmw,
    otherIdeas,
    ...evaluationFor({ title: chosen.title, description: chosen.description || "", originality }),
    currentStep: 0,
    completed: {},
    xpAwarded: {},
    xp: 0,
    switchHistory: [],
    finished: false,
  };
}
