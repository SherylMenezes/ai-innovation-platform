import { useMemo, useRef, useState } from "react";
import "./Level2Ideate.css";
import StickerArt from "../StickerArt";
import mascotImage from "../institute-explorer.webp";
import {
  ALL_STEPS,
  AI_STEP,
  MINDMAP_BRANCHES,
  SCAMPER_PROMPTS,
  TECHNIQUES,
  XP_FOR_IDEA_CHOSEN,
  XP_PER_TECHNIQUE,
  createInitialState,
} from "./level2Config";
import * as ai from "./level2MockAi";
import { Confetti, Icon, LevelTopbar, MentorDrawer, ProgressRing } from "../levelKit";
import { level2ResultKey, useAutosave, writeJson } from "../levelUtils";

// Standalone Level 2 (Ideate) page — a full-screen workspace with its own
// "Back to dashboard" button instead of the Student Panel sidebar.
// Not wired into App.jsx / StudentPanel.jsx; preview via /level2-preview.html.
// AI calls go through level2MockAi.js. All classes are prefixed l2-.

const DEFAULT_HMW =
  "How might we help students sort campus waste correctly without slowing down their lunch break?";

const STEP_ICON = { mindmap: "map", scamper: "layers", reverse: "repeat", randomword: "shuffle", brainwriting: "pen", ai: "spark" };
const accent = (s) => ({ "--acc": s.color, "--acc-soft": s.soft });

function loadDraft(key, hmw) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...createInitialState(hmw), ...JSON.parse(raw), hmw };
  } catch { /* ignore */ }
  return createInitialState(hmw);
}

export default function Level2Ideate({
  hmw = DEFAULT_HMW,
  challengeId = "inst-201",
  challengeTitle = "Smart Campus Waste Tracking System",
  onSaveAndContinue,
  onBackToDashboard,
  onBackToLevel1,
  onStartNextLevel,
}) {
  const storageKey = `l2-ideate:${challengeId}`;
  const [state, setState] = useState(() => loadDraft(storageKey, hmw));
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState(null);
  const [celebrate, setCelebrate] = useState(0);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const saveStatus = useAutosave(storageKey, state);

  const update = (fn) => setState((s) => ({ ...s, ...(typeof fn === "function" ? fn(s) : fn) }));
  const toastSeq = useRef(0);
  const flash = (msg, xp) => { toastSeq.current += 1; setToast({ msg, xp, id: toastSeq.current }); setTimeout(() => setToast(null), 2600); };
  const burst = () => { setCelebrate((n) => n + 1); setTimeout(() => setCelebrate(0), 2200); };

  // A technique counts as done only if it was completed AND still meets its rule,
  // so editing a done step below the rule re-locks the steps after it.
  const isDone = (t) => !!state.completed[t.key] && t.isDone(state);
  const doneCount = TECHNIQUES.filter(isDone).length;
  const allDone = doneCount === TECHNIQUES.length;
  const firstOpen = TECHNIQUES.findIndex((t) => !isDone(t));
  const unlockedUpTo = allDone ? ALL_STEPS.length - 1 : firstOpen;
  const step = ALL_STEPS[state.currentStep];

  const goTo = (i) => {
    if (i > unlockedUpTo) { flash(i === 5 ? "Finish all 5 techniques first" : "Complete the earlier steps first"); return; }
    update({ currentStep: i });
  };

  const completeStep = () => {
    const t = TECHNIQUES[state.currentStep];
    if (!t.isDone(state)) return;
    const firstTime = !state.xpAwarded[t.key];
    update((s) => ({
      completed: { ...s.completed, [t.key]: true },
      xpAwarded: { ...s.xpAwarded, [t.key]: true },
      xp: s.xp + (firstTime ? XP_PER_TECHNIQUE : 0),
      currentStep: Math.min(s.currentStep + 1, ALL_STEPS.length - 1),
    }));
    if (firstTime) { flash(`${t.name} complete!`, XP_PER_TECHNIQUE); burst(); } else flash(`${t.name} updated`);
  };

  const run = async (key, fn) => {
    setBusy(key);
    try { await fn(); } finally { setBusy(""); }
  };

  // ---------- AI idea actions ----------
  const pushIdeas = (ideas, replace) =>
    update((s) => ({
      aiIdeas: replace ? ideas : [...s.aiIdeas, ...ideas],
      ideaHistory: [...s.ideaHistory, ...ideas],
      mergeSelection: replace ? [] : s.mergeSelection,
    }));

  const handleGenerate = () =>
    run("generate", async () => {
      const ideas = await ai.generateIdeas(state, state.genRound);
      pushIdeas(ideas, true);
      update((s) => ({ genRound: s.genRound + 1 }));
    });

  const handleRemix = (idea) =>
    run(`remix-${idea.id}`, async () => {
      const remixed = await ai.remixIdea(idea);
      update((s) => ({
        aiIdeas: s.aiIdeas.map((i) => (i.id === idea.id ? remixed : i)),
        ideaHistory: [...s.ideaHistory, remixed],
        mergeSelection: s.mergeSelection.filter((id) => id !== idea.id),
      }));
    });

  const toggleMerge = (id) =>
    update((s) => {
      if (s.mergeSelection.includes(id)) return { mergeSelection: s.mergeSelection.filter((x) => x !== id) };
      return { mergeSelection: [...s.mergeSelection, id].slice(-2) };
    });

  const handleMerge = () =>
    run("merge", async () => {
      const [a, b] = state.mergeSelection.map((id) => state.aiIdeas.find((i) => i.id === id));
      const merged = await ai.mergeIdeas(a, b);
      pushIdeas([merged], false);
      update({ mergeSelection: [] });
      flash("Merged into one concept");
    });

  const chooseIdea = (idea) => update({ chosenIdea: { ...idea } });

  const handleOwnIdea = () =>
    run("own", async () => {
      const { title, description } = state.ownIdea;
      const scored = await ai.scoreOwnIdea(title, description);
      const idea = { id: "own", title: title.trim(), description: description.trim(), ...scored, pathways: ["Your own idea"], origin: "own" };
      update((s) => ({ ownIdea: { ...s.ownIdea, originality: scored.originality }, chosenIdea: idea, ideaHistory: [...s.ideaHistory, idea] }));
    });

  const handleSaveContinue = () => {
    const payload = {
      challengeId,
      hmw: state.hmw,
      techniques: {
        mindmap: state.mindmap,
        scamper: state.scamper,
        reverseThinking: state.reversals,
        randomWord: state.wordLinks,
        brainwriting: state.rounds,
      },
      ideasShown: state.ideaHistory,
      chosenIdea: state.chosenIdea,
      originalityScore: state.chosenIdea?.originality ?? null,
      xpEarned: state.xp + XP_FOR_IDEA_CHOSEN,
    };
    // Hand the result to Level 3 (read back via level2ResultKey).
    writeJson(level2ResultKey(challengeId), { ...payload, challengeTitle, savedAt: new Date().toISOString() });
    update((s) => ({ xp: s.xp + XP_FOR_IDEA_CHOSEN, finished: true }));
    burst();
    onSaveAndContinue?.(payload);
  };

  const mentorContext = useMemo(() => {
    const pts = Object.values(state.mindmap).flat().filter((p) => p.trim()).length;
    const sc = state.scamper.filter((a) => a.trim()).length;
    const rv = state.reversals.filter((r) => r.flip.trim()).length;
    return {
      stepName: step.name,
      summary: `So far: ${pts} mind-map points, ${sc} SCAMPER answers, ${rv} reversals, ${state.wordLinks.length} word links, ${state.rounds.length} brainwriting rounds.`,
    };
  }, [state, step.name]);

  const topbar = (
    <LevelTopbar
      current={2}
      finished={state.finished}
      saveStatus={saveStatus}
      xp={state.xp}
      onBack={onBackToDashboard}
      onMentor={() => setMentorOpen(true)}
      onLevelClick={(n) => n === 1 && onBackToLevel1?.()}
    />
  );

  if (state.finished) {
    return (
      <div className="l2-app">
        {topbar}
        <div className="l2-finish">
          <img src={mascotImage} alt="" className="l2-finish-mascot" />
          <span className="l2-finish-badge"><Icon name="trophy" size={16} /> Level 2 complete</span>
          <h1>Evaluation unlocked!</h1>
          <p className="l2-finish-idea">“{state.chosenIdea?.title}”</p>
          <div className="l2-finish-stats">
            <div style={{ "--acc": "#F59E0B" }}><strong>+{state.xp}</strong><span>XP</span></div>
            <div style={{ "--acc": "#7C3AED" }}><strong>5/5</strong><span>techniques</span></div>
            <div style={{ "--acc": "#C026D3" }}><strong>{state.chosenIdea?.originality}</strong><span>originality</span></div>
          </div>
          <div className="l2-finish-actions">
            <button className="l2-btn l2-btn--ghost" onClick={() => update({ finished: false, currentStep: 5 })}>Review ideas</button>
            <button className="l2-btn l2-btn--primary" onClick={onStartNextLevel || onBackToDashboard}>Start Level 3 <Icon name="arrow" size={15} /></button>
          </div>
        </div>
        {celebrate > 0 && <Confetti key={celebrate} />}
      </div>
    );
  }

  return (
    <div className="l2-app">
      {topbar}

      <main className="l2-main">
        {/* HERO */}
        <section className="l2-hero">
          <div className="l2-hero-text">
            <span className="l2-hero-tag">Level 2 · Ideate</span>
            <h1>Let's find your big idea</h1>
            <p>{challengeTitle}</p>
          </div>
          <div className="l2-hero-right">
            <ProgressRing value={doneCount} total={5} />
            <StickerArt src={mascotImage} baseRotate={2} className="l2-hero-art" />
          </div>
        </section>

        {/* QUEST PATH */}
        <nav className="l2-quest" aria-label="Ideation steps">
          <div className="l2-quest-track"><div style={{ width: `${(Math.min(doneCount, 5) / 5) * 100}%` }} /></div>
          {ALL_STEPS.map((s, i) => {
            const done = i < 5 ? isDone(s) : false;
            const locked = i > unlockedUpTo;
            const current = i === state.currentStep;
            const cls = ["l2-node", done && "is-done", current && "is-current", locked && "is-locked"].filter(Boolean).join(" ");
            return (
              <button key={s.key} className={cls} style={accent(s)} onClick={() => goTo(i)} aria-current={current ? "step" : undefined} title={locked ? "Locked" : s.name}>
                <span className="l2-node-icon">
                  {locked ? <Icon name="lock" size={16} /> : <Icon name={STEP_ICON[s.key]} size={20} />}
                  {done && <span className="l2-node-check"><Icon name="check" size={10} /></span>}
                </span>
                <span className="l2-node-name">{s.name}</span>
              </button>
            );
          })}
        </nav>

        {/* STICKY HMW */}
        <div className="l2-hmw">
          <span className="l2-hmw-icon"><Icon name="flag" size={15} /></span>
          <p><span>HMW</span>{state.hmw}</p>
        </div>

        {/* STAGE */}
        <section className="l2-stage" style={accent(step)} key={step.key}>
          {state.currentStep < 5 ? (
            <TechniqueStep
              t={step}
              index={state.currentStep}
              state={state}
              update={update}
              done={isDone(step)}
              busy={busy}
              run={run}
              onPrev={() => (state.currentStep === 0 ? onBackToLevel1?.() : update({ currentStep: state.currentStep - 1 }))}
              onComplete={completeStep}
              openInvite={() => setInviteOpen(true)}
            />
          ) : (
            <AiIdeasStep
              state={state}
              update={update}
              allDone={allDone}
              busy={busy}
              remaining={TECHNIQUES.filter((t) => !isDone(t))}
              onGenerate={handleGenerate}
              onRemix={handleRemix}
              onToggleMerge={toggleMerge}
              onMerge={handleMerge}
              onChoose={chooseIdea}
              onOwnIdea={handleOwnIdea}
              onPrev={() => update({ currentStep: 4 })}
              onSave={handleSaveContinue}
            />
          )}
        </section>
      </main>

      {inviteOpen && <InviteDialog onClose={() => setInviteOpen(false)} challengeId={challengeId} onSimulate={() => {
        update((s) => ({ rounds: [...s.rounds, { id: s.rounds.length + 1, author: "Aarav", role: "teammate", ideas: ["Bin-side QR stickers with a 5-second sorting guide."] }] }));
        setInviteOpen(false);
        flash("Aarav added a round");
      }} />}

      {mentorOpen && <MentorDrawer context={mentorContext} onClose={() => setMentorOpen(false)} reply={ai.mentorReply} avatar={mascotImage} />}
      {celebrate > 0 && <Confetti key={celebrate} />}
      {toast && (
        <div className="l2-toast" role="status" key={toast.id}>
          <Icon name="check" size={15} /> {toast.msg}
          {toast.xp && <span className="l2-toast-xp">+{toast.xp} XP</span>}
        </div>
      )}
    </div>
  );
}

/* ===================================================================== */
/* Technique step shell                                                   */
/* ===================================================================== */

function TechniqueStep({ t, index, state, update, done, busy, run, onPrev, onComplete, openInvite }) {
  const [hintIdx, setHintIdx] = useState(null);
  const ruleMet = t.isDone(state);
  const pct = Math.min(1, t.count(state) / t.need) * 100;
  return (
    <>
      <header className="l2-stage-head">
        <span className="l2-stage-icon"><Icon name={STEP_ICON[t.key]} size={24} /></span>
        <div className="l2-stage-title">
          <span className="l2-stage-step">Step {index + 1} of 5</span>
          <h2>{t.name}</h2>
          <p>{t.tagline}</p>
        </div>
        <div className="l2-stage-tools">
          <div className={`l2-goal ${ruleMet ? "is-met" : ""}`} title={`Done when: ${t.doneWhen}`}>
            <div className="l2-goal-top">
              <span>{ruleMet ? <Icon name="check" size={13} /> : null} {t.doneWhen}</span>
              <strong>{Math.min(t.count(state), t.need)}/{t.need}</strong>
            </div>
            <div className="l2-goal-bar"><div style={{ width: `${pct}%` }} /></div>
          </div>
          <button className="l2-hint-btn" onClick={() => setHintIdx(hintIdx === null ? 0 : (hintIdx + 1) % t.hints.length)} aria-label="Get an AI hint">
            <Icon name="bulb" size={17} /> <span>Hint</span>
          </button>
        </div>
      </header>

      {hintIdx !== null && (
        <div className="l2-hint">
          <img src={mascotImage} alt="" />
          <div className="l2-hint-bubble">
            {t.hints[hintIdx]}
            <button onClick={() => setHintIdx(null)} aria-label="Close hint"><Icon name="x" size={12} /></button>
          </div>
        </div>
      )}

      <div className="l2-stage-body">
        {t.key === "mindmap" && <MindMapStep state={state} update={update} />}
        {t.key === "scamper" && <ScamperStep state={state} update={update} />}
        {t.key === "reverse" && <ReverseStep state={state} update={update} busy={busy} run={run} />}
        {t.key === "randomword" && <RandomWordStep state={state} update={update} />}
        {t.key === "brainwriting" && <BrainwritingStep state={state} update={update} busy={busy} run={run} openInvite={openInvite} />}
      </div>

      <footer className="l2-stage-foot">
        <button className="l2-btn l2-btn--ghost" onClick={onPrev}><Icon name="back" size={15} /> {index === 0 ? "Level 1" : "Back"}</button>
        <button className="l2-btn l2-btn--acc" disabled={!ruleMet} onClick={onComplete}>
          {done ? "Save & next" : <>Complete <span className="l2-btn-xp">+{XP_PER_TECHNIQUE} XP</span></>} <Icon name="arrow" size={15} />
        </button>
      </footer>
    </>
  );
}

/* ---------- Mind Map ---------- */
const BRANCH_COLORS = ["#7C3AED", "#2563EB", "#0D9488", "#D97706"];

function MindMapStep({ state, update }) {
  const setPoint = (branch, i, val) =>
    update((s) => ({ mindmap: { ...s.mindmap, [branch]: s.mindmap[branch].map((p, j) => (j === i ? val : p)) } }));
  const addPoint = (branch) => update((s) => ({ mindmap: { ...s.mindmap, [branch]: [...s.mindmap[branch], ""] } }));
  const removePoint = (branch, i) =>
    update((s) => ({ mindmap: { ...s.mindmap, [branch]: s.mindmap[branch].filter((_, j) => j !== i) } }));

  return (
    <div className="l2-mindmap">
      <div className="l2-mm-center">{state.hmw}</div>
      <div className="l2-mm-branches">
        {MINDMAP_BRANCHES.map((b, bi) => {
          const filled = state.mindmap[b.key].some((p) => p.trim());
          return (
            <div key={b.key} className={`l2-mm-branch ${filled ? "is-filled" : ""}`} style={{ "--br": BRANCH_COLORS[bi] }}>
              <div className="l2-mm-branch-head">
                {b.label}
                {filled && <span className="l2-mini-check"><Icon name="check" size={11} /></span>}
              </div>
              {state.mindmap[b.key].map((p, i) => (
                <div key={i} className="l2-point-row">
                  <input value={p} placeholder={i === 0 ? b.placeholder : "Another…"} onChange={(e) => setPoint(b.key, i, e.target.value)} aria-label={`${b.label} point ${i + 1}`} />
                  {state.mindmap[b.key].length > 1 && (
                    <button className="l2-icon-btn" onClick={() => removePoint(b.key, i)} aria-label="Remove point"><Icon name="x" size={13} /></button>
                  )}
                </div>
              ))}
              <button className="l2-add" onClick={() => addPoint(b.key)}><Icon name="plus" size={13} /> Add</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- SCAMPER ---------- */
function ScamperStep({ state, update }) {
  return (
    <div className="l2-scamper-grid">
      {SCAMPER_PROMPTS.map((p, i) => {
        const filled = !!state.scamper[i].trim();
        return (
          <label key={p.letter} className={`l2-scamper-card ${filled ? "is-filled" : ""}`}>
            <span className="l2-letter">{filled ? <Icon name="check" size={16} /> : p.letter}</span>
            <span className="l2-scamper-title">{p.title}</span>
            <textarea
              value={state.scamper[i]}
              onChange={(e) => update((s) => ({ scamper: s.scamper.map((a, j) => (j === i ? e.target.value : a)) }))}
              placeholder={p.question}
            />
          </label>
        );
      })}
    </div>
  );
}

/* ---------- Reverse Thinking ---------- */
function ReverseStep({ state, update, busy, run }) {
  const setField = (i, field, val) =>
    update((s) => ({ reversals: s.reversals.map((r, j) => (j === i ? { ...r, [field]: val } : r)) }));
  const suggest = () =>
    run("reverse", async () => {
      const worse = await ai.suggestReversals(state.hmw);
      update((s) => ({
        reversals: [...s.reversals.filter((r) => r.worse.trim() || r.flip.trim()), ...worse.map((w) => ({ worse: w, flip: "" }))],
      }));
    });

  return (
    <div className="l2-reverse">
      <div className="l2-reverse-head">
        <span className="is-worse">😈 Make it worse</span>
        <span />
        <span className="is-flip">😇 Flip it</span>
        <span />
      </div>
      {state.reversals.map((r, i) => (
        <div key={i} className={`l2-reverse-row ${r.worse.trim() && r.flip.trim() ? "is-filled" : ""}`}>
          <textarea className="is-worse" value={r.worse} onChange={(e) => setField(i, "worse", e.target.value)} placeholder="Hide the bins where nobody walks" aria-label={`Reversal ${i + 1}: make it worse`} />
          <span className="l2-flip-arrow"><Icon name="repeat" size={15} /></span>
          <textarea className="is-flip" value={r.flip} onChange={(e) => setField(i, "flip", e.target.value)} placeholder="Bright bins right at the canteen exit" aria-label={`Reversal ${i + 1}: flipped solution`} />
          {state.reversals.length > 1 ? (
            <button className="l2-icon-btn" onClick={() => update((s) => ({ reversals: s.reversals.filter((_, j) => j !== i) }))} aria-label="Remove reversal"><Icon name="x" size={13} /></button>
          ) : <span />}
        </div>
      ))}
      <div className="l2-actions">
        <button className="l2-btn l2-btn--ghost" onClick={() => update((s) => ({ reversals: [...s.reversals, { worse: "", flip: "" }] }))}><Icon name="plus" size={14} /> Add reversal</button>
        <button className="l2-btn l2-btn--soft" onClick={suggest} disabled={busy === "reverse"}><Icon name="spark" size={14} /> {busy === "reverse" ? "Thinking…" : "Suggest with AI"}</button>
      </div>
    </div>
  );
}

/* ---------- Random Word ---------- */
function RandomWordStep({ state, update }) {
  const [spin, setSpin] = useState(0);
  const newWord = () => { setSpin((n) => n + 1); update((s) => ({ currentWord: ai.pickRandomWord(s.currentWord) })); };
  const connect = () => {
    if (!state.wordDraft.trim()) return;
    setSpin((n) => n + 1);
    update((s) => ({
      wordLinks: [...s.wordLinks, { word: s.currentWord, connection: s.wordDraft.trim() }],
      wordDraft: "",
      currentWord: ai.pickRandomWord(s.currentWord),
    }));
  };
  return (
    <div className="l2-random">
      <div className="l2-word-card">
        <div className="l2-word" key={spin}>{state.currentWord}</div>
        <button className="l2-word-new" onClick={newWord}><Icon name="shuffle" size={15} /> New word</button>
      </div>
      <div className="l2-word-connect">
        <textarea value={state.wordDraft} onChange={(e) => update({ wordDraft: e.target.value })} placeholder={`How could "${state.currentWord}" help solve it?`} aria-label={`Connect ${state.currentWord} to the problem`} />
        <button className="l2-btn l2-btn--acc" onClick={connect} disabled={!state.wordDraft.trim()}><Icon name="plus" size={14} /> Connect</button>
      </div>
      {state.wordLinks.length > 0 && (
        <div className="l2-word-links">
          {state.wordLinks.map((w, i) => (
            <div key={i} className="l2-word-link">
              <span className="l2-word-chip">{w.word}</span>
              <input value={w.connection} onChange={(e) => update((s) => ({ wordLinks: s.wordLinks.map((x, j) => (j === i ? { ...x, connection: e.target.value } : x)) }))} aria-label={`Connection for ${w.word}`} />
              <button className="l2-icon-btn" onClick={() => update((s) => ({ wordLinks: s.wordLinks.filter((_, j) => j !== i) }))} aria-label="Remove"><Icon name="x" size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Brainwriting ---------- */
function BrainwritingStep({ state, update, busy, run, openInvite }) {
  const setIdea = (roundIdx, i, val) =>
    update((s) => ({ rounds: s.rounds.map((r, ri) => (ri === roundIdx ? { ...r, ideas: r.ideas.map((x, j) => (j === i ? val : x)) } : r)) }));
  const addIdea = (roundIdx) =>
    update((s) => ({ rounds: s.rounds.map((r, ri) => (ri === roundIdx ? { ...r, ideas: [...r.ideas, ""] } : r)) }));
  const nextRound = () => update((s) => ({ rounds: [...s.rounds, { id: s.rounds.length + 1, author: "You", role: "student", ideas: [""] }] }));
  const aiRound = () =>
    run("brain", async () => {
      const ideas = await ai.brainwriteRound(state);
      update((s) => ({ rounds: [...s.rounds, { id: s.rounds.length + 1, author: "AI", role: "ai", ideas }] }));
    });
  const avatar = (r) => (r.role === "ai" ? <Icon name="spark" size={14} /> : r.author.charAt(0).toUpperCase());

  return (
    <div className="l2-brain">
      <ol className="l2-rounds">
        {state.rounds.map((r, ri) => (
          <li key={r.id} className={`l2-round role-${r.role}`}>
            <span className="l2-avatar">{avatar(r)}</span>
            <div className="l2-round-body">
              <div className="l2-round-head">
                <strong>Round {r.id}</strong>
                <span>{r.role === "ai" ? "AI" : r.author}</span>
              </div>
              {r.ideas.map((idea, i) => (
                <input key={i} value={idea} onChange={(e) => setIdea(ri, i, e.target.value)} placeholder={ri === 0 ? "First idea…" : "Yes, and…"} aria-label={`Round ${r.id} idea ${i + 1}`} />
              ))}
              <button className="l2-add" onClick={() => addIdea(ri)}><Icon name="plus" size={13} /> Add</button>
            </div>
          </li>
        ))}
      </ol>
      <div className="l2-actions">
        <button className="l2-btn l2-btn--ghost" onClick={nextRound}><Icon name="plus" size={14} /> Next round</button>
        <button className="l2-btn l2-btn--soft" onClick={aiRound} disabled={busy === "brain"}><Icon name="spark" size={14} /> {busy === "brain" ? "Writing…" : "AI round"}</button>
        <button className="l2-btn l2-btn--soft" onClick={openInvite}><Icon name="users" size={14} /> Invite team</button>
      </div>
    </div>
  );
}

/* ===================================================================== */
/* Step 6 – AI ideas                                                      */
/* ===================================================================== */

function Originality({ value, reason }) {
  const tone = value >= 85 ? "high" : value >= 72 ? "mid" : "low";
  return (
    <div className={`l2-orig tone-${tone}`} title={reason}>
      <div className="l2-orig-bar"><div style={{ width: `${value}%` }} /></div>
      <strong>{value}</strong>
      {reason && <p>{reason}</p>}
    </div>
  );
}

function AiIdeasStep({ state, update, allDone, busy, remaining, onGenerate, onRemix, onToggleMerge, onMerge, onChoose, onOwnIdea, onPrev, onSave }) {
  if (!allDone) {
    return (
      <div className="l2-locked">
        <span className="l2-locked-icon"><Icon name="lock" size={28} /></span>
        <h2>Finish all 5 techniques to unlock</h2>
        <div className="l2-locked-list">
          {remaining.map((r) => <span key={r.key} className="l2-locked-chip" style={accent(r)}><Icon name={STEP_ICON[r.key]} size={13} /> {r.name}</span>)}
        </div>
      </div>
    );
  }

  const { aiIdeas, mergeSelection, chosenIdea, ownIdea } = state;
  const canOwn = ownIdea.title.trim() && ownIdea.description.trim();
  const ownChosen = chosenIdea?.origin === "own";

  return (
    <>
      <header className="l2-stage-head">
        <span className="l2-stage-icon"><Icon name="spark" size={24} /></span>
        <div className="l2-stage-title">
          <span className="l2-stage-step">Final step</span>
          <h2>{AI_STEP.name}</h2>
          <p>{AI_STEP.tagline}</p>
        </div>
        <div className="l2-stage-tools">
          {aiIdeas.length > 0 && (
            <button className="l2-btn l2-btn--ghost" onClick={onMerge} disabled={mergeSelection.length !== 2 || busy === "merge"} title="Tick 2 ideas to merge">
              <Icon name="merge" size={15} /> {busy === "merge" ? "Merging…" : `Merge ${mergeSelection.length}/2`}
            </button>
          )}
          <button className="l2-btn l2-btn--acc" onClick={onGenerate} disabled={busy === "generate"}>
            <Icon name={aiIdeas.length ? "refresh" : "spark"} size={15} /> {busy === "generate" ? "Generating…" : aiIdeas.length ? "Refresh" : "Generate ideas"}
          </button>
        </div>
      </header>

      {aiIdeas.length === 0 && (
        <button className="l2-generate-hero" onClick={onGenerate} disabled={busy === "generate"}>
          {busy === "generate" ? <><span className="l2-spinner" /> Mixing your 5 techniques…</> : <><Icon name="spark" size={26} /> Generate my ideas</>}
        </button>
      )}

      <div className="l2-idea-grid">
        {aiIdeas.map((idea, idx) => {
          const chosen = chosenIdea?.id === idea.id;
          const ticked = mergeSelection.includes(idea.id);
          return (
            <article key={idea.id} className={`l2-idea ${chosen ? "is-chosen" : ""} ${ticked ? "is-ticked" : ""}`} style={{ animationDelay: `${idx * 0.08}s` }}>
              <div className="l2-idea-top">
                <span className="l2-idea-num">#{idx + 1}</span>
                {idea.origin !== "ai" && <span className="l2-idea-origin">{idea.origin === "merge" ? "Merged" : "Remixed"}</span>}
                <label className="l2-merge-tick" title="Select to merge">
                  <input type="checkbox" checked={ticked} onChange={() => onToggleMerge(idea.id)} /> Merge
                </label>
              </div>
              <h3>{idea.title}</h3>
              <p className="l2-idea-desc">{idea.description}</p>
              <Originality value={idea.originality} reason={idea.reason} />
              <div className="l2-tags">{idea.pathways.map((p) => <span key={p} className="l2-tag">{p}</span>)}</div>
              <div className="l2-idea-actions">
                <button className={`l2-btn ${chosen ? "l2-btn--done" : "l2-btn--acc"}`} onClick={() => onChoose(idea)}>
                  {chosen ? <><Icon name="check" size={14} /> Chosen</> : "Choose"}
                </button>
                <button className="l2-btn l2-btn--ghost" onClick={() => onRemix(idea)} disabled={busy === `remix-${idea.id}`}>
                  <Icon name="shuffle" size={14} /> {busy === `remix-${idea.id}` ? "…" : "Remix"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className={`l2-own ${ownChosen ? "is-chosen" : ""}`}>
        <div className="l2-own-head"><Icon name="pen" size={16} /> Or use your own idea</div>
        <input value={ownIdea.title} maxLength={120} placeholder="Idea title" aria-label="Own idea title"
          onChange={(e) => update((s) => ({ ownIdea: { ...s.ownIdea, title: e.target.value, originality: null }, chosenIdea: s.chosenIdea?.origin === "own" ? null : s.chosenIdea }))} />
        <textarea value={ownIdea.description} placeholder="What does it do, and for whom?" aria-label="Own idea description"
          onChange={(e) => update((s) => ({ ownIdea: { ...s.ownIdea, description: e.target.value, originality: null }, chosenIdea: s.chosenIdea?.origin === "own" ? null : s.chosenIdea }))} />
        <div className="l2-own-foot">
          {ownChosen && <Originality value={ownIdea.originality} reason={chosenIdea.reason} />}
          <button className={`l2-btn ${ownChosen ? "l2-btn--done" : "l2-btn--acc"}`} onClick={onOwnIdea} disabled={!canOwn || busy === "own"}>
            {busy === "own" ? "Scoring…" : ownChosen ? <><Icon name="check" size={14} /> Using mine</> : "Score & use"}
          </button>
        </div>
      </div>

      <footer className="l2-stage-foot">
        <button className="l2-btn l2-btn--ghost" onClick={onPrev}><Icon name="back" size={15} /> Back</button>
        <button className="l2-btn l2-btn--finish" disabled={!chosenIdea} onClick={onSave}>
          Save &amp; go to Evaluation <span className="l2-btn-xp">+{XP_FOR_IDEA_CHOSEN} XP</span> <Icon name="arrow" size={15} />
        </button>
      </footer>
    </>
  );
}

/* ===================================================================== */
/* Overlays                                                               */
/* ===================================================================== */

function InviteDialog({ onClose, onSimulate, challengeId }) {
  const link = `${window.location.origin}/join/${challengeId}/brainwriting`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="l2-overlay" onClick={onClose}>
      <div className="l2-dialog" role="dialog" aria-label="Invite team" onClick={(e) => e.stopPropagation()}>
        <div className="l2-dialog-head">
          <h3><Icon name="users" size={18} /> Invite your team</h3>
          <button className="l2-icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="l2-copy-row">
          <input readOnly value={link} aria-label="Invite link" />
          <button className="l2-btn l2-btn--primary" onClick={() => { navigator.clipboard?.writeText(link).catch(() => {}); setCopied(true); }}>{copied ? "Copied!" : "Copy"}</button>
        </div>
        <button className="l2-add" onClick={onSimulate}>Preview: simulate a teammate round</button>
      </div>
    </div>
  );
}
