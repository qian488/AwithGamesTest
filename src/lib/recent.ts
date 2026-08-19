// Client-safe localStorage utilities for "recently played" tracking.
// Functions are SSR-safe (return defaults when window is undefined).

export type RecentEntry = { slug: string; t: number };

const KEY = "awith-recent";
const MAX = 64;

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRecent(): RecentEntry[] {
  const ls = safeStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is RecentEntry =>
        !!e && typeof e.slug === "string" && typeof e.t === "number"
    );
  } catch {
    return [];
  }
}

export function recordRecent(slug: string) {
  const ls = safeStorage();
  if (!ls) return;
  const now = Date.now();
  const cur = readRecent().filter((e) => e.slug !== slug);
  cur.unshift({ slug, t: now });
  const trimmed = cur.slice(0, MAX);
  try {
    ls.setItem(KEY, JSON.stringify(trimmed));
    // Notify other tabs / listeners.
    window.dispatchEvent(new CustomEvent("awith-recent-updated"));
  } catch {
    /* quota or disabled */
  }
}

export function clearRecent() {
  const ls = safeStorage();
  if (!ls) return;
  try {
    ls.removeItem(KEY);
    window.dispatchEvent(new CustomEvent("awith-recent-updated"));
  } catch {
    /* ignore */
  }
}
