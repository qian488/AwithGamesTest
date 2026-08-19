// Client-safe localStorage utilities for score tracking.
// Games running inside the GameFrame iframe broadcast their scores via
// postMessage({ type: "awith-score", score: number }). GameFrame stores them
// here so the leaderboard page can render them.

export type ScoreEntry = {
  slug: string;
  best: number;
  latest: number;
  plays: number;
  updatedAt: number;
};

const KEY = "awith-scores";

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readAll(): Record<string, ScoreEntry> {
  const ls = safeStorage();
  if (!ls) return {};
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, ScoreEntry>;
  } catch {
    return {};
  }
}

export function getScore(slug: string): ScoreEntry | undefined {
  return readAll()[slug];
}

export function readAllScores(): ScoreEntry[] {
  return Object.values(readAll()).sort((a, b) => b.best - a.best);
}

export function recordScore(slug: string, score: number) {
  const ls = safeStorage();
  if (!ls) return;
  if (typeof score !== "number" || !Number.isFinite(score)) return;
  const all = readAll();
  const prev = all[slug];
  all[slug] = {
    slug,
    best: Math.max(prev?.best ?? 0, score),
    latest: score,
    plays: (prev?.plays ?? 0) + 1,
    updatedAt: Date.now(),
  };
  try {
    ls.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent("awith-score-updated"));
  } catch {
    /* quota or disabled */
  }
}

export function clearScores() {
  const ls = safeStorage();
  if (!ls) return;
  try {
    ls.removeItem(KEY);
    window.dispatchEvent(new CustomEvent("awith-score-updated"));
  } catch {
    /* ignore */
  }
}
