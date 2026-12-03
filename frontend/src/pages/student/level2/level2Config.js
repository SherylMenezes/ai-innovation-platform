// Static configuration for the standalone Level 2 (Ideate) UI.
// Steps, "done when" rules, prompts and hint text live here so the
// component file stays focused on layout and state.

export const XP_PER_TECHNIQUE = 50;
export const XP_FOR_IDEA_CHOSEN = 100;

export const MINDMAP_BRANCHES = [
  { key: "users", label: "Users & needs", placeholder: "Who is affected and what do they need?" },
  { key: "tech", label: "Technology", placeholder: "What technologies could help?" },
  { key: "process", label: "Process & system", placeholder: "What process or system could be improved?" },
  { key: "opps", label: "Opportunities", placeholder: "What solution directions come to mind?" },
];

export const SCAMPER_PROMPTS = [
  { letter: "S", title: "Substitute", question: "What could be replaced or substituted?" },
  { letter: "C", title: "Combine", question: "What could be combined?" },
  { letter: "A", title: "Adapt", question: "What could be adapted from something that already exists?" },
  { letter: "M", title: "Modify", question: "What could be changed, enlarged, or simplified?" },
  { letter: "P", title: "Put to another use", question: "Could something be used in a different way?" },
  { letter: "E", title: "Eliminate", question: "What could be removed or simplified?" },
  { letter: "R", title: "Rearrange", question: "What could be reordered or done differently?" },
];

export const RANDOM_WORDS = [
  "Mirror", "Bridge", "Seed", "Compass", "Echo", "Lantern", "Puzzle", "River",
  "Magnet", "Orchestra", "Ladder", "Garden", "Clock", "Kite", "Map", "Recipe",
  "Thermostat", "Beehive", "Passport", "Sponge", "Traffic light", "Library",
];

// Each technique step. `count(s) >= need` is the "Done when" rule; the
// same rules should be enforced by the backend before Level 3 unlocks.
// `color` drives the accent of the whole step screen.
const filled = (list) => list.filter((x) => x.trim()).length;

const defineTechnique = (t) => ({
  ...t,
  isDone: (s) => t.count(s) >= t.need,
  progress: (s) => `${Math.min(t.count(s), t.need)}/${t.need} ${t.unit}`,
});

export const TECHNIQUES = [
  defineTechnique({
    key: "mindmap",
    name: "Mind Map",
    tagline: "Branch out from the problem.",
    color: "#7C3AED",
    soft: "#F1EAFF",
    doneWhen: "Fill all 4 branches",
    unit: "branches",
    need: 4,
    count: (s) => MINDMAP_BRANCHES.filter((b) => filled(s.mindmap[b.key]) > 0).length,
    hints: [
      "Name one real person who feels this problem every day.",
      "Technology can be simple: QR codes, SMS, even paper.",
      "What already works nearby that you could build on?",
    ],
  }),
  defineTechnique({
    key: "scamper",
    name: "SCAMPER",
    tagline: "Seven twists on what exists.",
    color: "#2563EB",
    soft: "#E6EEFF",
    doneWhen: "Answer any 4 of 7",
    unit: "answered",
    need: 4,
    count: (s) => filled(s.scamper),
    hints: [
      "Start with Eliminate: which step do people hate most?",
      "Combine two things your users already use.",
      "What does your school own that sits idle?",
    ],
  }),
  defineTechnique({
    key: "reverse",
    name: "Reverse Thinking",
    tagline: "Make it worse, then flip it.",
    color: "#E11D48",
    soft: "#FFE8EE",
    doneWhen: "Flip 3 bad ideas",
    unit: "flipped",
    need: 3,
    count: (s) => s.reversals.filter((r) => r.worse.trim() && r.flip.trim()).length,
    hints: [
      "Go wild on the left — silly ideas flip best.",
      "Ask: what is the exact opposite of this?",
      "Make it worse for one specific user, then flip it.",
    ],
  }),
  defineTechnique({
    key: "randomword",
    name: "Random Word",
    tagline: "Spark ideas from a random word.",
    color: "#D97706",
    soft: "#FFF3DC",
    doneWhen: "Connect 2 words",
    unit: "connected",
    need: 2,
    count: (s) => s.wordLinks.filter((w) => w.connection.trim()).length,
    hints: [
      "List the word's shape, purpose and feeling.",
      "Weird links often make the best ideas.",
      "How would this object solve your problem?",
    ],
  }),
  defineTechnique({
    key: "brainwriting",
    name: "Brainwriting",
    tagline: "Build ideas round by round.",
    color: "#0D9488",
    soft: "#DDF7F3",
    doneWhen: "Write 2 rounds",
    unit: "rounds",
    need: 2,
    count: (s) => s.rounds.filter((r) => r.ideas.some((i) => i.trim())).length,
    hints: [
      "Round 2: pick one idea and say \"Yes, and…\"",
      "Let AI or a teammate add a round, then build on it.",
      "Merge two earlier ideas into one sentence.",
    ],
  }),
];

export const AI_STEP = {
  key: "ai",
  name: "AI Ideas",
  tagline: "Pick the idea you'll take forward.",
  color: "#C026D3",
  soft: "#FBE8FF",
};

export const ALL_STEPS = [...TECHNIQUES, AI_STEP];

export function createInitialState(hmw) {
  return {
    hmw,
    currentStep: 0,
    completed: {},
    xpAwarded: {},
    xp: 0,
    genRound: 0,
    mindmap: { users: [""], tech: [""], process: [""], opps: [""] },
    scamper: ["", "", "", "", "", "", ""],
    reversals: [{ worse: "", flip: "" }],
    currentWord: RANDOM_WORDS[0],
    wordDraft: "",
    wordLinks: [],
    rounds: [{ id: 1, author: "You", role: "student", ideas: [""] }],
    aiIdeas: [],
    ideaHistory: [],
    mergeSelection: [],
    ownIdea: { title: "", description: "", originality: null },
    chosenIdea: null,
    savedAt: null,
    finished: false,
  };
}
