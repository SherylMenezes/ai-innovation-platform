import { useMemo, useRef, useState } from "react";
import "../level2/Level2Ideate.css";
import "./Level3Evaluate.css";
import StickerArt from "../StickerArt";
import mascotImage from "../institute-explorer.webp";
import { Confetti, Icon, LevelTopbar, MentorDrawer, ProgressRing } from "../levelKit";
import { level2ResultKey, readJson, useAutosave, writeJson } from "../levelUtils";
import {
  DEMO_LEVEL2,
  PARAMS,
  STEPS,
  SWOT_BOXES,
  XP_FOR_FINISH,
  XP_PER_STEP,
  countedPoints,
  createInitialState,
  evaluationFor,
  matrixPosition,
  overallOf,
  topRisks,
} from "./level3Config";
import * as ai from "./level3MockAi";

// Standalone Level 3 (Evaluate) page — same layout as Level 2.
// Input: the result Level 2 hands over (prop `level2Result`, or the copy
// Level 2 saved under level2ResultKey). Output: `onSaveAndContinue(payload)`
// plus a copy saved under `l3-result:<challengeId>` for Level 4.

const accent = (s) => ({ "--acc": s.color, "--acc-soft": s.soft });
const SUMMARY_NODE = { key: "summary", name: "Summary", icon: "trophy", color: "#16A34A", soft: "#E3F8EA" };
const paramOf = (key) => PARAMS.find((p) => p.key === key);
const swotKey = (swot) => JSON.stringify(SWOT_BOXES.map((b) => countedPoints(swot[b.key]).map((p) => p.text)));

function resolveLevel2(level2Result, challengeId) {
  if (level2Result?.chosenIdea) return { data: level2Result, demo: false };
  const saved = readJson(level2ResultKey(challengeId));
  if (saved?.chosenIdea) return { data: saved, demo: false };
  return { data: DEMO_LEVEL2, demo: true };
}

function loadDraft(key, level2) {
  const fresh = { ...createInitialState(level2), sourceTitle: level2.chosenIdea.title };
  const saved = readJson(key);
  // Re-doing Level 2 with a different idea starts Level 3 afresh.
  if (saved && saved.sourceTitle === fresh.sourceTitle) return { ...fresh, ...saved };
  return fresh;
}

export default function Level3Evaluate({
  level2Result,
  challengeId = "inst-201",
  challengeTitle,
  onSaveAndContinue,
  onBackToDashboard,
  onBackToLevel2,
  onBackToLevel1,
  onStartNextLevel,
}) {
  const [{ data: level2, demo }] = useState(() => resolveLevel2(level2Result, challengeId));
  const title = challengeTitle || level2.challengeTitle || DEMO_LEVEL2.challengeTitle;
  const storageKey = `l3-evaluate:${challengeId}`;
  const [state, setState] = useState(() => loadDraft(storageKey, level2));
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState(null);
  const [celebrate, setCelebrate] = useState(0);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState(null);
  const toastSeq = useRef(0);
  const saveStatus = useAutosave(storageKey, state);

  const update = (fn) => setState((s) => ({ ...s, ...(typeof fn === "function" ? fn(s) : fn) }));
  const flash = (msg, xp) => { toastSeq.current += 1; setToast({ msg, xp, id: toastSeq.current }); setTimeout(() => setToast(null), 2600); };
  const burst = () => { setCelebrate((n) => n + 1); setTimeout(() => setCelebrate(0), 2200); };
  const run = async (key, fn) => { setBusy(key); try { await fn(); } finally { setBusy(""); } };

  const isDone = (t) => !!state.completed[t.key] && t.isDone(state);
  const doneCount = STEPS.filter(isDone).length;
  const allDone = doneCount === STEPS.length;
  const firstOpen = STEPS.findIndex((t) => !isDone(t));
  const unlockedUpTo = allDone ? STEPS.length : firstOpen;
  const onSummary = state.currentStep >= STEPS.length;
  const step = onSummary ? SUMMARY_NODE : STEPS[state.currentStep];
  const nodes = [...STEPS, SUMMARY_NODE];

  const goTo = (i) => {
    if (i > unlockedUpTo) { flash(i === STEPS.length ? "Finish all 6 steps first" : "Complete the earlier steps first"); return; }
    update({ currentStep: i });
  };

  const completeStep = () => {
    const t = STEPS[state.currentStep];
    if (!t.isDone(state)) return;
    const firstTime = !state.xpAwarded[t.key];
    update((s) => ({
      completed: { ...s.completed, [t.key]: true },
      xpAwarded: { ...s.xpAwarded, [t.key]: true },
      xp: s.xp + (firstTime ? XP_PER_STEP : 0),
      currentStep: Math.min(s.currentStep + 1, STEPS.length),
    }));
    if (firstTime) { flash(`${t.name} complete!`, XP_PER_STEP); burst(); } else flash(`${t.name} updated`);
  };

  // ---------- AI actions ----------
  const draftSwot = () =>
    run("swot", async () => {
      const draft = await ai.draftSwot(state.idea);
      update((s) => ({ swot: Object.fromEntries(SWOT_BOXES.map((b) => [b.key, [...s.swot[b.key].filter((p) => p.text.trim()), ...draft[b.key]]])) }));
      flash("AI draft added — keep or edit each point");
    });
  const loadCompetitors = () =>
    run("competitors", async () => {
      const list = await ai.findCompetitors(state.idea);
      update({ competitors: list });
    });
  const scoreIdea = () =>
    run("scoring", async () => {
      const scores = await ai.scoreIdea(state);
      update((s) => ({ scores, scoredFor: swotKey(s.swot) }));
    });
  const predictRisks = () =>
    run("risks", async () => {
      const { risks, feasibility } = await ai.predictRisks(state);
      update({ risks, feasibility });
    });
  const compareIdeas = () =>
    run("decision", async () => {
      const alternatives = await ai.scoreAlternatives(state);
      update({ alternatives });
    });

  const doSwitch = (alt) => {
    update((s) => ({
      ...evaluationFor({ title: alt.title, description: alt.description, originality: alt.originality ?? alt.scores.innovation * 10 }),
      otherIdeas: [{ title: s.idea.title, description: s.idea.description, originality: s.idea.originality }, ...s.otherIdeas.filter((o) => o.title !== alt.title)],
      completed: {},
      currentStep: 0,
      scoredFor: null,
      switchHistory: [...s.switchHistory, { from: s.idea.title, to: alt.title }],
    }));
    setSwitchTarget(null);
    flash("Switched idea — redo steps 1–5 for it");
  };

  const handleSaveContinue = () => {
    const matrix = matrixPosition(state.scores);
    const totalOf = (sc) => PARAMS.reduce((sum, p) => sum + (sc[p.key] || 0), 0);
    const chosenScores = Object.fromEntries(state.scores.map((x) => [x.key, x.score]));
    const payload = {
      challengeId,
      hmw: state.hmw,
      idea: state.idea,
      swot: Object.fromEntries(SWOT_BOXES.map((b) => [b.key, countedPoints(state.swot[b.key]).map((p) => p.text)])),
      competitors: state.competitors.map(({ name, what, differs, note }) => ({ name, what, differs, note })),
      scores: state.scores.map(({ key, score, reason, evidence }) => ({ key, score, reason, evidence })),
      overallScore: overallOf(state.scores),
      risks: state.risks.map(({ group, title: t, severity, fix, note }) => ({ group, title: t, severity, fix, note })),
      feasibility: state.feasibility,
      matrix: { impact: matrix.impact, value: matrix.value, quadrant: matrix.quadrant.label },
      ranking: [
        { title: state.idea.title, scores: chosenScores, total: totalOf(chosenScores), chosen: true },
        ...(state.alternatives || []).map((a) => ({ title: a.title, scores: a.scores, total: totalOf(a.scores), chosen: false })),
      ],
      switchHistory: state.switchHistory,
      xpEarned: state.xp + XP_FOR_FINISH,
    };
    writeJson(`l3-result:${challengeId}`, { ...payload, savedAt: new Date().toISOString() });
    update((s) => ({ xp: s.xp + XP_FOR_FINISH, finished: true }));
    burst();
    onSaveAndContinue?.(payload);
  };

  const mentorContext = useMemo(() => {
    const filled = SWOT_BOXES.map((b) => `${countedPoints(state.swot[b.key]).length} ${b.label.toLowerCase()}`).join(", ");
    return {
      stepName: step.name,
      ideaTitle: state.idea.title,
      scores: state.scores,
      summary: `SWOT: ${filled}.`,
    };
  }, [state, step.name]);

  const topbar = (
    <LevelTopbar
      current={3}
      finished={state.finished}
      saveStatus={saveStatus}
      xp={state.xp}
      onBack={onBackToDashboard}
      onMentor={() => setMentorOpen(true)}
      onLevelClick={(n) => (n === 2 ? onBackToLevel2?.() : n === 1 ? onBackToLevel1?.() : null)}
    />
  );

  if (state.finished) {
    const m = matrixPosition(state.scores);
    return (
      <div className="l2-app">
        {topbar}
        <div className="l2-finish">
          <img src={mascotImage} alt="" className="l2-finish-mascot" />
          <span className="l2-finish-badge"><Icon name="trophy" size={16} /> Level 3 complete</span>
          <h1>Submission unlocked!</h1>
          <p className="l2-finish-idea">“{state.idea.title}”</p>
          <div className="l2-finish-stats">
            <div style={{ "--acc": "#F59E0B" }}><strong>+{state.xp}</strong><span>XP</span></div>
            <div style={{ "--acc": "#7C3AED" }}><strong>{overallOf(state.scores)}</strong><span>overall score</span></div>
            <div style={{ "--acc": m.quadrant.color }}><strong className="l3-finish-quad">{m.quadrant.label}</strong><span>matrix</span></div>
          </div>
          <div className="l2-finish-actions">
            <button className="l2-btn l2-btn--ghost" onClick={() => update({ finished: false, currentStep: STEPS.length })}>Review evaluation</button>
            <button className="l2-btn l2-btn--primary" onClick={onStartNextLevel || onBackToDashboard}>Start Level 4 <Icon name="arrow" size={15} /></button>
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
        {demo && (
          <div className="l3-demo-note"><Icon name="alert" size={15} /> Showing a demo idea — finish Level 2 to evaluate your own.</div>
        )}

        {/* HERO */}
        <section className="l2-hero l3-hero">
          <div className="l2-hero-text">
            <span className="l2-hero-tag">Level 3 · Evaluate</span>
            <h1>Put your idea to the test</h1>
            <p>{title}</p>
          </div>
          <div className="l2-hero-right">
            <ProgressRing value={doneCount} total={STEPS.length} />
            <StickerArt src={mascotImage} baseRotate={2} className="l2-hero-art" />
          </div>
        </section>

        {/* QUEST PATH */}
        <nav className="l2-quest l3-quest" aria-label="Evaluation steps">
          <div className="l2-quest-track"><div className="l3-quest-fill" style={{ width: `${(doneCount / STEPS.length) * 100}%` }} /></div>
          {nodes.map((s, i) => {
            const done = i < STEPS.length ? isDone(s) : state.finished;
            const locked = i > unlockedUpTo;
            const current = i === state.currentStep;
            const cls = ["l2-node", done && "is-done", current && "is-current", locked && "is-locked"].filter(Boolean).join(" ");
            return (
              <button key={s.key} className={cls} style={accent(s)} onClick={() => goTo(i)} aria-current={current ? "step" : undefined} title={locked ? "Locked" : s.name}>
                <span className="l2-node-icon">
                  {locked ? <Icon name="lock" size={16} /> : <Icon name={s.icon} size={20} />}
                  {done && <span className="l2-node-check"><Icon name="check" size={10} /></span>}
                </span>
                <span className="l2-node-name">{s.name}</span>
              </button>
            );
          })}
        </nav>

        {/* STICKY CHOSEN IDEA */}
        <div className="l3-ideabar">
          <span className="l3-ideabar-icon"><Icon name="bulb" size={18} /></span>
          <div className="l3-ideabar-text">
            <strong>{state.idea.title}</strong>
            <p>{state.idea.description}</p>
            <span className="l3-ideabar-hmw"><b>HMW</b> {state.hmw}</span>
          </div>
          <div className="l3-ideabar-score" title="Originality score from Level 2">
            <strong>{Math.round(state.idea.originality)}</strong>
            <span>originality</span>
          </div>
        </div>

        {/* STAGE */}
        <section className="l2-stage" style={accent(step)} key={`${step.key}-${state.idea.title}`}>
          {onSummary ? (
            <SummaryView state={state} onPrev={() => update({ currentStep: STEPS.length - 1 })} onSave={handleSaveContinue} />
          ) : (
            <StepShell t={step} index={state.currentStep} state={state} done={isDone(step)}
              onPrev={() => (state.currentStep === 0 ? onBackToLevel2?.() : update({ currentStep: state.currentStep - 1 }))}
              onComplete={completeStep}
            >
              {step.key === "swot" && <SwotStep state={state} update={update} busy={busy} onDraft={draftSwot} />}
              {step.key === "competitors" && <CompetitorStep state={state} update={update} busy={busy} onFind={loadCompetitors} />}
              {step.key === "scoring" && <ScoringStep state={state} update={update} busy={busy} onScore={scoreIdea} />}
              {step.key === "risks" && <RiskStep state={state} update={update} busy={busy} onPredict={predictRisks} />}
              {step.key === "matrix" && <MatrixStep state={state} update={update} onImprove={() => update({ currentStep: 2 })} />}
              {step.key === "decision" && <DecisionStep state={state} update={update} busy={busy} onCompare={compareIdeas} onSwitch={setSwitchTarget} />}
            </StepShell>
          )}
        </section>
      </main>

      {switchTarget && (
        <div className="l2-overlay" onClick={() => setSwitchTarget(null)}>
          <div className="l2-dialog" role="dialog" aria-label="Switch idea" onClick={(e) => e.stopPropagation()}>
            <div className="l2-dialog-head">
              <h3><Icon name="shuffle" size={18} /> Switch to this idea?</h3>
              <button className="l2-icon-btn" onClick={() => setSwitchTarget(null)} aria-label="Close"><Icon name="x" /></button>
            </div>
            <p className="l3-dialog-text"><strong>{switchTarget.title}</strong> becomes your idea. Steps 1–5 restart for it; XP you already earned stays.</p>
            <div className="l3-dialog-actions">
              <button className="l2-btn l2-btn--ghost" onClick={() => setSwitchTarget(null)}>Cancel</button>
              <button className="l2-btn l2-btn--primary" onClick={() => doSwitch(switchTarget)}>Switch idea</button>
            </div>
          </div>
        </div>
      )}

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
/* Step shell                                                             */
/* ===================================================================== */

function StepShell({ t, index, state, done, onPrev, onComplete, children }) {
  const [hintIdx, setHintIdx] = useState(null);
  const ruleMet = t.isDone(state);
  const pct = Math.min(1, t.count(state) / t.need) * 100;
  return (
    <>
      <header className="l2-stage-head">
        <span className="l2-stage-icon"><Icon name={t.icon} size={24} /></span>
        <div className="l2-stage-title">
          <span className="l2-stage-step">Step {index + 1} of {STEPS.length}</span>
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

      <div className="l2-stage-body">{children}</div>

      <footer className="l2-stage-foot">
        <button className="l2-btn l2-btn--ghost" onClick={onPrev}><Icon name="back" size={15} /> {index === 0 ? "Level 2" : "Back"}</button>
        <button className="l2-btn l2-btn--acc" disabled={!ruleMet} onClick={onComplete}>
          {done ? "Save & next" : <>Complete <span className="l2-btn-xp">+{XP_PER_STEP} XP</span></>} <Icon name="arrow" size={15} />
        </button>
      </footer>
    </>
  );
}

function AiStart({ icon, label, loadingLabel, busy, onClick, note }) {
  return (
    <div className="l3-ai-start">
      <button className="l2-generate-hero" onClick={onClick} disabled={busy}>
        {busy ? <><span className="l2-spinner" /> {loadingLabel}</> : <><Icon name={icon} size={24} /> {label}</>}
      </button>
      {note && <p className="l3-muted">{note}</p>}
    </div>
  );
}

/* ---------- Step 1: SWOT ---------- */
function SwotStep({ state, update, busy, onDraft }) {
  const setBox = (key, fn) => update((s) => ({ swot: { ...s.swot, [key]: fn(s.swot[key]) } }));
  const hasAiPending = SWOT_BOXES.some((b) => state.swot[b.key].some((p) => p.ai && !p.ok));
  return (
    <div className="l3-swot-wrap">
      <div className="l3-toolbar">
        <button className="l2-btn l2-btn--soft" onClick={onDraft} disabled={busy === "swot"}>
          <Icon name="spark" size={15} /> {busy === "swot" ? "Drafting…" : "Draft with AI"}
        </button>
        {hasAiPending && <span className="l3-muted"><Icon name="eye" size={14} /> Keep or edit each AI point — only reviewed points count.</span>}
      </div>
      <div className="l3-swot">
        {SWOT_BOXES.map((b) => {
          const list = state.swot[b.key];
          const counted = countedPoints(list).length;
          return (
            <div key={b.key} className={`l3-swot-box ${counted >= 2 ? "is-filled" : ""}`} style={accent(b)}>
              <div className="l3-swot-head">
                <span className="l3-swot-letter">{b.label[0]}</span>
                <div>
                  <strong>{b.label}</strong>
                  <span>{b.prompt}</span>
                </div>
                <span className="l3-count">{counted >= 2 ? <Icon name="check" size={11} /> : null}{counted}/2</span>
              </div>
              {list.map((p) => (
                <div key={p.id} className={`l3-point ${p.ai && !p.ok ? "is-draft" : ""}`}>
                  <input
                    value={p.text}
                    onChange={(e) => setBox(b.key, (l) => l.map((x) => (x.id === p.id ? { ...x, text: e.target.value, ok: true } : x)))}
                    aria-label={`${b.label} point`}
                  />
                  {p.ai && !p.ok && (
                    <button className="l3-keep" onClick={() => setBox(b.key, (l) => l.map((x) => (x.id === p.id ? { ...x, ok: true } : x)))} title="Keep this AI point">
                      <Icon name="check" size={13} /> Keep
                    </button>
                  )}
                  <button className="l2-icon-btn" onClick={() => setBox(b.key, (l) => l.filter((x) => x.id !== p.id))} aria-label="Remove point"><Icon name="x" size={13} /></button>
                </div>
              ))}
              <button className="l2-add" onClick={() => update((s) => {
                const n = (s.pointSeq || 0) + 1;
                return { pointSeq: n, swot: { ...s.swot, [b.key]: [...s.swot[b.key], { id: `own-${n}`, text: "", ai: false, ok: true }] } };
              })}>
                <Icon name="plus" size={13} /> Add point
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Step 2: Competitors ---------- */
function CompetitorStep({ state, update, busy, onFind }) {
  if (!state.competitors.length) {
    return <AiStart icon="search" label="Find similar solutions" loadingLabel="Looking for similar solutions…" busy={busy === "competitors"} onClick={onFind} />;
  }
  return (
    <div className="l3-competitors">
      <p className="l3-muted"><Icon name="alert" size={14} /> AI-suggested — check them before you cite them.</p>
      {state.competitors.map((c, i) => (
        <article key={c.id} className={`l3-comp ${c.note.trim() ? "is-filled" : ""}`} style={{ animationDelay: `${i * 0.06}s` }}>
          <div className="l3-comp-info">
            <span className="l3-comp-avatar">{c.name.charAt(0)}</span>
            <div>
              <h4>{c.name}</h4>
              <p>{c.what}</p>
              <span className="l3-comp-diff"><b>Gap:</b> {c.differs}</span>
            </div>
          </div>
          <textarea
            value={c.note}
            onChange={(e) => update((s) => ({ competitors: s.competitors.map((x) => (x.id === c.id ? { ...x, note: e.target.value } : x)) }))}
            placeholder="How is my idea different or better?"
            aria-label={`How my idea differs from ${c.name}`}
          />
        </article>
      ))}
    </div>
  );
}

/* ---------- Step 3: Scoring ---------- */
function ScoringStep({ state, update, busy, onScore }) {
  if (!state.scores) {
    return <AiStart icon="gauge" label="Score my idea" loadingLabel="Scoring with your SWOT and competitors…" busy={busy === "scoring"} onClick={onScore} note="Uses your SWOT, competitor notes and Level 2 originality as evidence." />;
  }
  const overall = overallOf(state.scores);
  const stale = state.scoredFor && state.scoredFor !== swotKey(state.swot);
  return (
    <div className="l3-scoring">
      <div className="l3-overall">
        <div className="l3-overall-num"><strong>{overall}</strong><span>/100</span></div>
        <div>
          <strong>Overall score</strong>
          <p>Average of the six scores below.</p>
        </div>
        <button className="l2-btn l2-btn--ghost" onClick={onScore} disabled={busy === "scoring"}>
          <Icon name="refresh" size={14} /> {busy === "scoring" ? "Scoring…" : "Rescore"}
        </button>
      </div>
      {stale && <p className="l3-warn"><Icon name="alert" size={14} /> Your SWOT changed since scoring — rescore to update.</p>}
      <div className="l3-score-grid">
        {state.scores.map((sc, i) => {
          const p = paramOf(sc.key);
          return (
            <article key={sc.key} className={`l3-score ${sc.reviewed ? "is-reviewed" : ""}`} style={{ ...accent(p), animationDelay: `${i * 0.06}s` }}>
              <div className="l3-score-top">
                <span className="l3-score-icon"><Icon name={p.icon} size={18} /></span>
                <div>
                  <h4>{p.label}</h4>
                  <span>{p.note}</span>
                </div>
                <strong className="l3-score-num">{sc.score}<small>/10</small></strong>
              </div>
              <div className="l3-bar"><div style={{ width: `${sc.score * 10}%` }} /></div>
              <p className="l3-score-reason">{sc.reason}</p>
              {sc.evidence.length > 0 && (
                <div className="l3-evidence">{sc.evidence.map((e) => <span key={e}>{e}</span>)}</div>
              )}
              <button
                className={`l3-review ${sc.reviewed ? "is-on" : ""}`}
                onClick={() => update((s) => ({ scores: s.scores.map((x) => (x.key === sc.key ? { ...x, reviewed: !x.reviewed } : x)) }))}
                aria-pressed={sc.reviewed}
              >
                <Icon name={sc.reviewed ? "check" : "eye"} size={14} /> {sc.reviewed ? "Reviewed" : "Mark reviewed"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Step 4: Risks & feasibility ---------- */
function RiskStep({ state, update, busy, onPredict }) {
  if (!state.risks.length) {
    return <AiStart icon="shield" label="Predict risks" loadingLabel="Predicting risks and effort…" busy={busy === "risks"} onClick={onPredict} />;
  }
  const top = new Set(topRisks(state.risks).map((r) => r.id));
  const groups = ["Technical", "Adoption", "Execution"];
  const f = state.feasibility;
  return (
    <div className="l3-risk-layout">
      <div className="l3-risk-groups">
        {groups.map((g) => {
          const list = state.risks.filter((r) => r.group === g);
          if (!list.length) return null;
          return (
            <div key={g} className="l3-risk-group">
              <h4>{g} risks</h4>
              {list.map((r) => (
                <article key={r.id} className={`l3-risk sev-${r.severity.toLowerCase()} ${top.has(r.id) ? "is-top" : ""}`}>
                  <div className="l3-risk-head">
                    <span className="l3-sev">{r.severity}</span>
                    {top.has(r.id) && <span className="l3-top-tag">Top risk</span>}
                  </div>
                  <strong>{r.title}</strong>
                  <p><b>AI fix:</b> {r.fix}</p>
                  <input
                    value={r.note}
                    onChange={(e) => update((s) => ({ risks: s.risks.map((x) => (x.id === r.id ? { ...x, note: e.target.value } : x)) }))}
                    placeholder={top.has(r.id) ? "Your mitigation (required)" : "Your mitigation (optional)"}
                    aria-label={`Mitigation for ${r.title}`}
                  />
                </article>
              ))}
            </div>
          );
        })}
      </div>
      {f && (
        <aside className="l3-feas">
          <h4><Icon name="wrench" size={16} /> What it takes to build</h4>
          <div className="l3-feas-row"><Icon name="users" size={15} /><div><span>Skills</span><div className="l3-chips">{f.skills.map((x) => <em key={x}>{x}</em>)}</div></div></div>
          <div className="l3-feas-row"><Icon name="clock" size={15} /><div><span>Rough time</span><strong>{f.time}</strong></div></div>
          <div className="l3-feas-row"><Icon name="layers" size={15} /><div><span>Tools</span><div className="l3-chips">{f.tools.map((x) => <em key={x}>{x}</em>)}</div></div></div>
          <div className="l3-feas-row"><Icon name="coins" size={15} /><div><span>Cost level</span>
            <div className={`l3-cost cost-${f.cost.toLowerCase()}`}>{["Low", "Medium", "High"].map((c) => <i key={c} className={c === f.cost ? "on" : ""}>{c}</i>)}</div>
          </div></div>
        </aside>
      )}
    </div>
  );
}

/* ---------- Step 5: Impact vs value matrix ---------- */
function MatrixStep({ state, update, onImprove }) {
  const m = matrixPosition(state.scores);
  const QUADS = [
    { key: "bet", label: "Big bet" },
    { key: "quick", label: "Quick win" },
    { key: "low", label: "Low priority" },
    { key: "addon", label: "Easy add-on" },
  ];
  return (
    <div className="l3-matrix-layout">
      <div className="l3-matrix-wrap">
        <span className="l3-axis-y">Impact →</span>
        <div className="l3-matrix">
          {QUADS.map((q) => (
            <div key={q.key} className={`l3-quad q-${q.key} ${m.quadrant.key === q.key ? "is-on" : ""}`}><span>{q.label}</span></div>
          ))}
          <span className="l3-dot" style={{ left: `${(m.value / 10) * 100}%`, bottom: `${(m.impact / 10) * 100}%`, "--dot": m.quadrant.color }} title={`Impact ${m.impact}, value ${m.value}`} />
        </div>
        <span className="l3-axis-x">Value (ease, cost, feasibility) →</span>
      </div>
      <div className="l3-matrix-info" style={{ "--q": m.quadrant.color }}>
        <span className="l3-quad-chip">{m.quadrant.label}</span>
        <p>{m.quadrant.line}</p>
        <div className="l3-matrix-nums">
          <div><strong>{m.impact}</strong><span>Impact</span></div>
          <div><strong>{m.value}</strong><span>Value</span></div>
        </div>
        <button className={`l2-btn ${state.matrixConfirmed ? "l2-btn--done" : "l2-btn--acc"}`} onClick={() => update((s) => ({ matrixConfirmed: !s.matrixConfirmed }))}>
          <Icon name="check" size={15} /> {state.matrixConfirmed ? "Position confirmed" : "Looks right"}
        </button>
        <button className="l3-link" onClick={onImprove}>Improve my scores</button>
      </div>
    </div>
  );
}

/* ---------- Step 6: Decision matrix ---------- */
function DecisionStep({ state, update, busy, onCompare, onSwitch }) {
  const chosenScores = Object.fromEntries(state.scores.map((x) => [x.key, x.score]));
  const total = (sc) => PARAMS.reduce((sum, p) => sum + (sc[p.key] || 0), 0);

  if (state.otherIdeas.length && !state.alternatives) {
    return <AiStart icon="scale" label="Compare with my other ideas" loadingLabel="Scoring your other Level 2 ideas…" busy={busy === "decision"} onClick={onCompare} note={`${state.otherIdeas.length} other ideas from Level 2, scored on the same six parameters.`} />;
  }
  const rows = [
    { title: state.idea.title, scores: chosenScores, chosen: true },
    ...(state.alternatives || []).map((a) => ({ ...a, chosen: false })),
  ].map((r) => ({ ...r, total: total(r.scores) }));
  // Ties keep the chosen idea on top — only a strictly better idea is a reason to switch.
  const best = rows.reduce((b, r) => (r.total > b.total ? r : b), rows[0]);

  return (
    <div className="l3-decision">
      <div className="l3-table-wrap">
        <table className="l3-table">
          <thead>
            <tr>
              <th>Idea</th>
              {PARAMS.map((p) => <th key={p.key} title={p.note} style={{ "--acc": p.color }}><Icon name={p.icon} size={14} /><span>{p.label.split(" ")[0]}</span></th>)}
              <th>Total</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.title} className={`${r === best ? "is-best" : ""} ${r.chosen ? "is-chosen" : ""}`}>
                <td className="l3-td-idea">
                  <strong>{r.title}</strong>
                  {r.chosen && <span className="l3-mine">Your idea</span>}
                  {r === best && <span className="l3-best">Best total</span>}
                </td>
                {PARAMS.map((p) => (
                  <td key={p.key}><span className="l3-cell" style={{ "--v": r.scores[p.key] / 10, "--acc": p.color }}>{r.scores[p.key]}</span></td>
                ))}
                <td className="l3-td-total">{r.total}<small>/60</small></td>
                <td>
                  {!r.chosen && <button className="l2-btn l2-btn--ghost l3-switch" onClick={() => onSwitch(r)}>Switch</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!state.otherIdeas.length && <p className="l3-muted">No other ideas from Level 2 to compare — your idea is the only option.</p>}
      <div className={`l3-keep-card ${state.decision === "kept" ? "is-kept" : ""}`}>
        <div>
          <strong>{state.decision === "kept" ? "You're keeping your idea" : best.chosen ? "Your idea has the best total" : `"${best.title}" scores higher`}</strong>
          <p>{best.chosen ? "Confirm it to finish the evaluation." : "Keep yours if it fits your team better, or switch to the stronger one."}</p>
        </div>
        <button className={`l2-btn ${state.decision === "kept" ? "l2-btn--done" : "l2-btn--acc"}`} onClick={() => update((s) => ({ decision: s.decision === "kept" ? null : "kept" }))}>
          <Icon name="check" size={15} /> {state.decision === "kept" ? "Idea kept" : "Keep my idea"}
        </button>
      </div>
    </div>
  );
}

/* ---------- Summary ---------- */
function SummaryView({ state, onPrev, onSave }) {
  const m = matrixPosition(state.scores);
  const overall = overallOf(state.scores);
  const risks = topRisks(state.risks);
  return (
    <>
      <header className="l2-stage-head">
        <span className="l2-stage-icon"><Icon name="trophy" size={24} /></span>
        <div className="l2-stage-title">
          <span className="l2-stage-step">All 6 steps done</span>
          <h2>Evaluation summary</h2>
          <p>Everything you found, on one page.</p>
        </div>
      </header>

      <div className="l3-summary">
        <div className="l3-sum-score">
          <div className="l3-overall-num is-big"><strong>{overall}</strong><span>/100</span></div>
          <span className="l3-quad-chip" style={{ "--q": m.quadrant.color }}>{m.quadrant.label}</span>
          <p>{m.quadrant.line}</p>
        </div>

        <div className="l3-sum-card">
          <h4><Icon name="gauge" size={16} /> Six scores</h4>
          {state.scores.map((sc) => {
            const p = paramOf(sc.key);
            return (
              <div key={sc.key} className="l3-sum-bar" style={accent(p)}>
                <span>{p.label}</span>
                <div className="l3-bar"><div style={{ width: `${sc.score * 10}%` }} /></div>
                <strong>{sc.score}</strong>
              </div>
            );
          })}
        </div>

        <div className="l3-sum-card">
          <h4><Icon name="grid" size={16} /> SWOT highlights</h4>
          <div className="l3-sum-swot">
            {SWOT_BOXES.map((b) => (
              <div key={b.key} style={accent(b)}>
                <span>{b.label}</span>
                <p>{countedPoints(state.swot[b.key])[0]?.text || "—"}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="l3-sum-card">
          <h4><Icon name="shield" size={16} /> Top risks</h4>
          {risks.map((r) => (
            <div key={r.id} className={`l3-sum-risk sev-${r.severity.toLowerCase()}`}>
              <span className="l3-sev">{r.severity}</span>
              <div>
                <strong>{r.title}</strong>
                <p>{r.note}</p>
              </div>
            </div>
          ))}
          <p className="l3-muted">{state.competitors.filter((c) => c.note.trim()).length} competitors reviewed · {state.switchHistory.length ? `switched idea ${state.switchHistory.length}×` : "kept original idea"}</p>
        </div>
      </div>

      <footer className="l2-stage-foot">
        <button className="l2-btn l2-btn--ghost" onClick={onPrev}><Icon name="back" size={15} /> Back</button>
        <button className="l2-btn l2-btn--finish" onClick={onSave}>
          Save &amp; go to Submit <span className="l2-btn-xp">+{XP_FOR_FINISH} XP</span> <Icon name="arrow" size={15} />
        </button>
      </footer>
    </>
  );
}
