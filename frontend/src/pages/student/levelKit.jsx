import { useState } from "react";
import { LEVELS } from "./levelUtils";

// Shared building blocks for the standalone challenge-level pages
// (Level 2 Ideate, Level 3 Evaluate). Visual classes (l2-*) live in
// level2/Level2Ideate.css, which every level page imports.

export function Icon({ name, size = 16 }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  switch (name) {
    case "check": return <svg {...p}><polyline points="20 6 9 17 4 12" /></svg>;
    case "lock": return <svg {...p}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>;
    case "spark": return <svg {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 3v4M17 5h4" /></svg>;
    case "chat": return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
    case "plus": return <svg {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
    case "x": return <svg {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
    case "arrow": return <svg {...p}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>;
    case "back": return <svg {...p}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>;
    case "refresh": return <svg {...p}><polyline points="23 4 23 10 17 10" /><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10" /></svg>;
    case "users": return <svg {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></svg>;
    case "map": return <svg {...p}><circle cx="12" cy="12" r="3" /><circle cx="4" cy="5" r="2" /><circle cx="20" cy="5" r="2" /><circle cx="4" cy="19" r="2" /><circle cx="20" cy="19" r="2" /><path d="M6 6.5l3.6 3.3M18 6.5l-3.6 3.3M6 17.5l3.6-3.3M18 17.5l-3.6-3.3" /></svg>;
    case "layers": return <svg {...p}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>;
    case "repeat": return <svg {...p}><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>;
    case "shuffle": return <svg {...p}><polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" /><polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" /><line x1="4" y1="4" x2="9" y2="9" /></svg>;
    case "pen": return <svg {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>;
    case "bulb": return <svg {...p}><path d="M9 18h6M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" /></svg>;
    case "star": return <svg {...p}><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" /></svg>;
    case "flag": return <svg {...p}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>;
    case "merge": return <svg {...p}><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="12" r="3" /><path d="M6 9v6M8.6 7.5l6.8 3M8.6 16.5l6.8-3" /></svg>;
    case "trophy": return <svg {...p}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1H8c-.6 0-1 .4-1 1v1h10v-1c0-.6-.4-1-1-1h-1c-.5 0-1-.4-1-1v-2.3c3-.6 5-2.9 5-6.7H4c0 3.8 2 6.1 5 6.7z" /></svg>;
    case "grid": return <svg {...p}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></svg>;
    case "search": return <svg {...p}><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.6" y2="16.6" /></svg>;
    case "gauge": return <svg {...p}><path d="M12 14l4-4" /><path d="M3.3 19a10 10 0 1 1 17.4 0" /></svg>;
    case "alert": return <svg {...p}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>;
    case "scale": return <svg {...p}><path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z" /></svg>;
    case "clock": return <svg {...p}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>;
    case "wrench": return <svg {...p}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z" /></svg>;
    case "coins": return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="M18.1 10.4A6 6 0 1 1 10.3 18M7 6h1v4M16.7 13.9l.7.7-2.8 2.8" /></svg>;
    case "shield": return <svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
    case "eye": return <svg {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>;
    default: return <svg {...p}><circle cx="12" cy="12" r="9" /></svg>;
  }
}

// Deterministic confetti burst (no Math.random during render).
const CONFETTI_COLORS = ["#7C3AED", "#2563EB", "#E11D48", "#F59E0B", "#0D9488", "#C026D3", "#22C55E"];
export function Confetti() {
  return (
    <div className="l2-confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(i % 9) * 0.05}s`,
            animationDuration: `${1.1 + ((i * 13) % 7) / 10}s`,
            "--drift": `${((i * 29) % 120) - 60}px`,
            "--spin": `${(i * 47) % 720}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function ProgressRing({ value, total, label = "steps" }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="l2-ring" role="img" aria-label={`${value} of ${total} ${label} complete`}>
      <svg viewBox="0 0 80 80" width="88" height="88">
        <circle cx="40" cy="40" r={r} className="l2-ring-track" />
        <circle cx="40" cy="40" r={r} className="l2-ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - value / total)} />
      </svg>
      <div className="l2-ring-label"><strong>{value}</strong><span>/{total}</span></div>
    </div>
  );
}

// Top bar shared by every level page. `current` is the level being worked
// on; `finished` marks it done (and the next one as current).
export function LevelTopbar({ current, finished, saveStatus, xp, onBack, onMentor, onLevelClick }) {
  return (
    <header className="l2-topbar">
      <button className="l2-back" onClick={onBack}><Icon name="back" size={16} /> Back to dashboard</button>
      <nav className="l2-levels" aria-label="Challenge levels">
        {LEVELS.map((lv, i) => {
          const active = finished ? current + 1 : current;
          const status = lv.n < active ? "done" : lv.n === active ? "current" : "locked";
          const clickable = status === "done" && onLevelClick;
          return (
            <div key={lv.n} className={`l2-level is-${status} ${clickable ? "is-link" : ""}`}>
              {i > 0 && <span className="l2-level-line" />}
              <button type="button" className="l2-level-btn" disabled={!clickable} onClick={() => clickable && onLevelClick(lv.n)}>
                <span className="l2-level-dot">{status === "done" ? <Icon name="check" size={12} /> : status === "locked" ? <Icon name="lock" size={11} /> : lv.n}</span>
                <span className="l2-level-name">{lv.label}</span>
              </button>
            </div>
          );
        })}
      </nav>
      <div className="l2-topbar-right">
        <span className={`l2-save is-${saveStatus}`} title={saveStatus === "saving" ? "Saving…" : "All changes saved"}>
          <span className="l2-save-dot" /> {saveStatus === "saving" ? "Saving" : "Saved"}
        </span>
        <span className="l2-xp-badge"><Icon name="star" size={14} /> {xp} XP</span>
        <button className="l2-mentor-btn" onClick={onMentor}><Icon name="chat" size={16} /> <span>AI Mentor</span></button>
      </div>
    </header>
  );
}

// Slide-in AI Mentor chat. `reply(question, context)` returns a Promise<string>.
export function MentorDrawer({ context, onClose, reply, avatar }) {
  const [messages, setMessages] = useState([{ from: "mentor", text: `Hi! You're on **${context.stepName}**. What are you stuck on?` }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const send = async () => {
    const q = input.trim();
    if (!q || thinking) return;
    setInput("");
    setMessages((m) => [...m, { from: "you", text: q }]);
    setThinking(true);
    const answer = await reply(q, context);
    setMessages((m) => [...m, { from: "mentor", text: answer }]);
    setThinking(false);
  };
  const render = (t) => t.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
  return (
    <div className="l2-overlay l2-overlay--right" onClick={onClose}>
      <aside className="l2-drawer" onClick={(e) => e.stopPropagation()} aria-label="AI Mentor">
        <div className="l2-drawer-head">
          {avatar && <img src={avatar} alt="" />}
          <div>
            <h3>AI Mentor</h3>
            <p>{context.stepName}</p>
          </div>
          <button className="l2-icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="l2-chat">
          {messages.map((m, i) => <div key={i} className={`l2-msg from-${m.from}`}>{render(m.text)}</div>)}
          {thinking && <div className="l2-msg from-mentor is-thinking"><span /><span /><span /></div>}
        </div>
        <div className="l2-chat-input">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Ask anything…" aria-label="Message the mentor" />
          <button className="l2-btn l2-btn--primary" onClick={send} disabled={!input.trim() || thinking} aria-label="Send"><Icon name="arrow" size={16} /></button>
        </div>
      </aside>
    </div>
  );
}
