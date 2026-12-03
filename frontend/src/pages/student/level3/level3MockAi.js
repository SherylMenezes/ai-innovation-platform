// Local stand-in for the Level 3 AI calls so the UI runs on its own.
// Each function returns a Promise shaped like a real API response.
// To go live, swap the bodies for backend calls and keep the shapes:
//   draftSwot        -> POST /api/ai/swot-analysis
//   findCompetitors  -> new endpoint (LLM + search)
//   scoreIdea        -> POST /api/ai/score-swot (extend to the 6 BRD parameters)
//   predictRisks     -> GET  /api/ai/risk-analysis (+ feasibility estimate)
//   scoreAlternatives-> POST /api/ai/rank-ideas
//   mentorReply      -> POST /api/ai/mentor/stream

import { countedPoints, overallOf } from "./level3Config";

const wait = (ms = 750) => new Promise((r) => setTimeout(r, ms));
const short = (t, n = 48) => (t.length > n ? `${t.slice(0, n).trim()}…` : t);
const clamp = (n) => Math.max(1, Math.min(10, Math.round(n)));
let seq = 0;
// Time-based so ids never collide with ones saved before a reload.
const id = (p) => `${p}-${Date.now().toString(36)}-${++seq}`;

function hash(text) {
  let h = 7;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 1009;
  return h;
}

const pt = (text) => ({ id: id("pt"), text, ai: true, ok: false });

export async function draftSwot(idea) {
  await wait(900);
  return {
    strengths: [
      pt(`"${short(idea.title, 40)}" is easy to explain in one line`),
      pt("Solves a problem students see every day"),
      pt("Cheap to pilot on one campus first"),
    ],
    weaknesses: [
      pt("Relies on people changing a daily habit"),
      pt("Needs someone to keep it running after launch"),
      pt("Success is hard to measure in the first weeks"),
    ],
    opportunities: [
      pt("Eco or tech clubs could adopt and run it"),
      pt("The data could help staff plan better"),
      pt("Could spread to nearby schools"),
    ],
    threats: [
      pt("Interest may drop after the first few weeks"),
      pt("Similar tools or campaigns may already exist"),
      pt("School approval or budget could cause delays"),
    ],
  };
}

export async function findCompetitors() {
  await wait(900);
  // Generic solution categories, not named products — the real endpoint
  // should return verified examples with sources.
  return [
    { id: id("c"), name: "General habit / task apps", what: "Phone apps that remind people to do small daily actions.", differs: "Not designed for a school setting or this exact problem.", note: "" },
    { id: id("c"), name: "Posters & staff reminders", what: "Signs, notices and teachers reminding students in person.", differs: "Free and familiar, but easy to ignore over time.", note: "" },
    { id: id("c"), name: "Commercial platforms", what: "Paid software or hardware sold to schools and offices.", differs: "Powerful, but costly and slow to set up.", note: "" },
    { id: id("c"), name: "Student clubs & campaigns", what: "Volunteer drives that tackle the problem for a few weeks.", differs: "High energy at first, but rarely lasts.", note: "" },
  ];
}

export async function scoreIdea(state) {
  await wait(1100);
  const s = (k) => countedPoints(state.swot[k]).map((p) => p.text);
  const [st, we, op, th] = [s("strengths"), s("weaknesses"), s("opportunities"), s("threats")];
  const noted = state.competitors.filter((c) => c.note.trim());
  const h = hash(state.idea.title);
  const orig = state.idea.originality ?? 70;
  const ev = (label, text) => (text ? `${label}: ${short(text, 38)}` : null);

  const rows = [
    {
      key: "feasibility",
      score: clamp(6 + (st.length - we.length) * 0.6 + (h % 3) - 1),
      reason: "A small student team can build a first version; the weaknesses mainly affect running it long-term.",
      evidence: [ev("Strength", st[0]), ev("Weakness", we[0])],
    },
    {
      key: "innovation",
      score: clamp(orig / 10 + (noted.length >= 2 ? 0.5 : -0.5)),
      reason: `Builds on your Level 2 originality of ${orig}/100${noted.length ? " and the differences you noted from existing solutions" : ""}.`,
      evidence: [`Originality: ${orig}/100`, noted[0] ? ev(`vs ${noted[0].name}`, noted[0].note) : null],
    },
    {
      key: "market",
      score: clamp(5 + op.length * 0.6 + (h % 4) * 0.4),
      reason: "Every student and staff member on campus is a potential user, with room to reach other schools.",
      evidence: [ev("Opportunity", op[0]), ev("Opportunity", op[1])],
    },
    {
      key: "complexity",
      score: clamp(7 - we.length * 0.4 + (h % 3) * 0.5),
      reason: "Mostly simple tools; the hardest part is keeping people engaged, not the technology.",
      evidence: [ev("Weakness", we[1] || we[0])],
    },
    {
      key: "scalability",
      score: clamp(5.5 + op.length * 0.5 - th.length * 0.2 + (h % 5) * 0.2),
      reason: "The same setup can be copied to more classes or schools with little extra work.",
      evidence: [ev("Opportunity", op[2] || op[0]), ev("Threat", th[0])],
    },
    {
      key: "cost",
      score: clamp(7 - th.length * 0.4 + (h % 4) * 0.3),
      reason: "Low starting cost; ongoing costs depend on any hardware or printing you add.",
      evidence: [ev("Threat", th[2] || th[1] || th[0])],
    },
  ];
  return rows.map((r) => ({ ...r, evidence: r.evidence.filter(Boolean), reviewed: false }));
}

export async function predictRisks(state) {
  await wait(1000);
  const we = countedPoints(state.swot.weaknesses).map((p) => p.text);
  const th = countedPoints(state.swot.threats).map((p) => p.text);
  const complexity = state.scores?.find((s) => s.key === "complexity")?.score ?? 6;
  const cost = state.scores?.find((s) => s.key === "cost")?.score ?? 6;
  return {
    risks: [
      { id: id("r"), group: "Adoption", title: th[0] || "People stop using it after the first week", severity: "High", fix: "Add a weekly reward or reminder and ask users what keeps them coming back.", note: "" },
      { id: id("r"), group: "Technical", title: we[0] || "The prototype is harder to build than expected", severity: "High", fix: "Build the smallest working version first and test it with 5 users.", note: "" },
      { id: id("r"), group: "Execution", title: "The team runs out of time before the deadline", severity: "Medium", fix: "Cut to one core feature and set weekly mini-deadlines.", note: "" },
      { id: id("r"), group: "Adoption", title: th[2] || "School approval takes longer than planned", severity: "Medium", fix: "Find a teacher sponsor early and share a one-page plan.", note: "" },
      { id: id("r"), group: "Technical", title: "Keeping any user data private and safe", severity: "Low", fix: "Collect only what you need and avoid personal details.", note: "" },
    ],
    feasibility: {
      skills: ["Basic app or web building", "Simple data tracking", "Talking to users"],
      time: complexity >= 7 ? "3–4 weeks for a pilot" : "5–7 weeks for a pilot",
      tools: ["No-code builder or React", "Spreadsheet or simple database", "QR codes / forms"],
      cost: cost >= 7 ? "Low" : cost >= 5 ? "Medium" : "High",
    },
  };
}

export async function scoreAlternatives(state) {
  await wait(1000);
  const keys = ["feasibility", "innovation", "market", "complexity", "scalability", "cost"];
  return state.otherIdeas.map((idea) => {
    const h = hash(idea.title + idea.description);
    const scores = Object.fromEntries(keys.map((k, i) => [k, clamp(4 + ((h >> i) % 6) + (k === "innovation" && idea.originality ? idea.originality / 40 - 1.5 : 0))]));
    return { ...idea, scores };
  });
}

export async function mentorReply(question, ctx) {
  await wait(700);
  const overall = ctx.scores ? ` Your overall score is ${overallOf(ctx.scores)}/100.` : "";
  return `You're on **${ctx.stepName}** for "${short(ctx.ideaTitle, 50)}".${overall} On "${short(question, 50)}": look for the weakest score or the highest risk, and write one small action that would improve it this week.`;
}
