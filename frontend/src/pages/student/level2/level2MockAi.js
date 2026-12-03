// Local stand-in for the AI endpoints so this UI runs on its own.
// Every function returns a Promise with a short delay, matching the shape
// a real API call would have. To go live, swap each body for a fetch to
// the backend (e.g. /api/ai/generate-ideas, /api/ai/remix-ideas) and keep
// the same return shapes.

import { RANDOM_WORDS } from "./level2Config";

const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));
let ideaCounter = 0;
const newId = () => `idea-${Date.now().toString(36)}-${++ideaCounter}`;

const firstFilled = (list) => list.map((x) => x.trim()).filter(Boolean);
const short = (text, n = 60) => (text.length > n ? `${text.slice(0, n).trim()}…` : text);

function collectSparks(state) {
  const sparks = [];
  Object.entries(state.mindmap).forEach(([branch, pts]) =>
    firstFilled(pts).forEach((p) => sparks.push({ text: p, tag: `Mind Map · ${branchLabel(branch)}` }))
  );
  const letters = ["Substitute", "Combine", "Adapt", "Modify", "Put to another use", "Eliminate", "Rearrange"];
  state.scamper.forEach((a, i) => a.trim() && sparks.push({ text: a.trim(), tag: `SCAMPER · ${letters[i]}` }));
  state.reversals.forEach((r) => r.flip.trim() && sparks.push({ text: r.flip.trim(), tag: "Reverse Thinking" }));
  state.wordLinks.forEach((w) => w.connection.trim() && sparks.push({ text: w.connection.trim(), tag: `Random Word · ${w.word}` }));
  state.rounds.forEach((r) => firstFilled(r.ideas).forEach((i) => sparks.push({ text: i, tag: `Brainwriting · Round ${r.id}` })));
  return sparks;
}

function branchLabel(key) {
  return { users: "Users", tech: "Technology", process: "Process", opps: "Opportunities" }[key] || key;
}

const FRAMES = [
  { prefix: "Community-powered", angle: "turns the people affected into contributors" },
  { prefix: "Low-tech", angle: "works without smartphones or constant internet" },
  { prefix: "Gamified", angle: "rewards small daily actions with visible progress" },
  { prefix: "Data-driven", angle: "uses simple tracking to show where effort matters most" },
  { prefix: "Peer-led", angle: "lets students run and improve it themselves" },
  { prefix: "Plug-in", angle: "slots into a routine people already follow" },
];

function originality(seedText) {
  let h = 0;
  for (const ch of seedText) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return 62 + (h % 34); // 62–95
}

function reasonFor(score, tags) {
  if (score >= 85) return `Rare combination of ${tags.length} techniques; few existing solutions take this angle.`;
  if (score >= 72) return "Builds on a familiar approach but adds a distinctive twist from your own input.";
  return "Similar ideas exist — strengthen it by leaning on what makes your users different.";
}

function buildIdea(sparkA, sparkB, frame, hmw) {
  const tags = [...new Set([sparkA.tag, sparkB?.tag].filter(Boolean))];
  const title = `${frame.prefix} ${short(sparkA.text, 38).replace(/[.…]$/, "")}`;
  const description = `A solution that ${frame.angle}. It starts from "${short(sparkA.text, 70)}"${
    sparkB ? ` and adds "${short(sparkB.text, 60)}"` : ""
  } to address: ${short(hmw, 90)}`;
  const score = originality(title + description);
  return { id: newId(), title, description, originality: score, reason: reasonFor(score, tags), pathways: tags, origin: "ai" };
}

export async function generateIdeas(state, round = 0) {
  await wait(900);
  const sparks = collectSparks(state);
  if (!sparks.length) return [];
  const ideas = [];
  for (let i = 0; i < 4; i++) {
    const a = sparks[(i * 3 + round * 2) % sparks.length];
    const b = sparks[(i * 5 + round * 3 + 1) % sparks.length];
    const frame = FRAMES[(i + round) % FRAMES.length];
    ideas.push(buildIdea(a, b === a ? null : b, frame, state.hmw));
  }
  return ideas;
}

export async function remixIdea(idea) {
  await wait(650);
  const twist = FRAMES[Math.floor(Math.random() * FRAMES.length)];
  const title = `${idea.title} — ${twist.prefix.toLowerCase()} remix`;
  const score = Math.min(97, idea.originality + 4 + Math.floor(Math.random() * 6));
  return {
    ...idea,
    id: newId(),
    title,
    description: `${idea.description} Remixed so it ${twist.angle}.`,
    originality: score,
    reason: reasonFor(score, idea.pathways),
    pathways: [...new Set([...idea.pathways, "Remix"])],
    origin: "remix",
  };
}

export async function mergeIdeas(a, b) {
  await wait(800);
  const pathways = [...new Set([...a.pathways, ...b.pathways, "Merge"])];
  const score = Math.min(98, Math.round((a.originality + b.originality) / 2) + 6);
  return {
    id: newId(),
    title: `${short(a.title, 30)} + ${short(b.title, 30)}`,
    description: `One concept that combines both directions: ${short(a.description, 90)} At the same time, ${short(
      b.description.charAt(0).toLowerCase() + b.description.slice(1),
      90
    )}`,
    originality: score,
    reason: reasonFor(score, pathways),
    pathways,
    origin: "merge",
  };
}

export async function scoreOwnIdea(title, description) {
  await wait(600);
  const score = originality(title + description);
  return { originality: score, reason: reasonFor(score, ["Your own idea"]) };
}

export async function suggestReversals(hmw) {
  await wait(600);
  const topic = short(hmw.replace(/^how might we\s*/i, ""), 50);
  return [
    `Hide all information about ${topic} so nobody knows it is a problem`,
    "Make the process take ten extra steps and require paperwork",
    "Only let one person be responsible and never thank them",
  ];
}

export async function brainwriteRound(state) {
  await wait(700);
  const last = state.rounds[state.rounds.length - 1];
  const base = firstFilled(last?.ideas || []);
  if (!base.length) return ["Start with one simple action students can do in under a minute."];
  return base.slice(0, 2).map((idea) => `Yes, and… ${short(idea, 60)} — could run weekly with a visible scoreboard.`);
}

export async function mentorReply(question, context) {
  await wait(700);
  const step = context.stepName;
  return `You're on **${step}**. ${context.summary} For "${short(question, 60)}": try writing the smallest possible version of your idea first, then ask who would use it tomorrow.`;
}

export function pickRandomWord(exclude) {
  const pool = RANDOM_WORDS.filter((w) => w !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}
