import { useEffect, useRef, useState } from "react";

// Non-component helpers shared by the level pages (see levelKit.jsx).

export function useAutosave(key, state) {
  const [status, setStatus] = useState("idle");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    setStatus("saving");
    const t = setTimeout(() => {
      try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* storage unavailable */ }
      setStatus("saved");
    }, 600);
    return () => clearTimeout(t);
  }, [key, state]);
  return status;
}

export function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

// Key under which Level 2 hands its result to Level 3.
export const level2ResultKey = (challengeId) => `l2-result:${challengeId}`;

export const LEVELS = [
  { n: 1, label: "Problem Canvas" },
  { n: 2, label: "Ideate" },
  { n: 3, label: "Evaluate" },
  { n: 4, label: "Submit" },
];

