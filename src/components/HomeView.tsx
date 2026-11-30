"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Game } from "@/lib/types";
import { readRecent } from "@/lib/recent";
import SearchBar from "./SearchBar";
import CustomizePanel from "./CustomizePanel";

// 分类强调色，与封面主题配色一致，用于门户卡片/外框着色
const CAT_ACCENT: Record<string, string> = {
  休闲: "#8fd4ff",
  街机: "#d08fff",
  益智: "#8fe0ff",
  棋牌: "#ffd24a",
  文字: "#9fb0ff",
  体育: "#b6f06a",
  动作: "#ff9b54",
  策略: "#8fb6ff",
  桌游: "#ffd24a",
  原型实验室: "#5b8cff",
};
const accentOf = (c?: string) => CAT_ACCENT[c || ""] || "var(--border)";

const COLLAPSED_LIMIT = 11;
const BUTTON_THRESHOLD = 13;

function ExpandIcon({ expanded }: { expanded: boolean }) {
  // Two diagonal arrows. When collapsed -> arrows point outward (expand);
  // when expanded -> arrows point inward (collapse).
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: "#f5f5f7" }}
    >
      {expanded ? (
        <>
          <path d="M4 14 L10 8" />
          <path d="M20 10 L14 16" />
          <path d="M4 14 L9 14" />
          <path d="M4 14 L4 9" />
          <path d="M20 10 L15 10" />
          <path d="M20 10 L20 15" />
        </>
      ) : (
        <>
          <path d="M9 4 L4 9" />
          <path d="M15 20 L20 15" />
          <path d="M4 9 L9 9" />
          <path d="M4 9 L4 4" />
          <path d="M20 15 L15 15" />
          <path d="M20 15 L20 20" />
        </>
      )}
    </svg>
  );
}

export default function HomeView({ games }: { games: Game[] }) {
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<{ slug: string; t: number }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<"all" | "prototype">("all");

  // Load recents on mount + cross-tab / in-page updates.
  useEffect(() => {
    setRecent(readRecent());
    function refresh() {
      setRecent(readRecent());
    }
    window.addEventListener("awith-recent-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("awith-recent-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const published = useMemo(
    () => games.filter((g) => g.status === "published"),
    [games]
  );

  const modeFiltered = useMemo(
    () =>
      mode === "prototype"
        ? published.filter((g) => g.category === "原型实验室")
        : published.filter((g) => g.category !== "原型实验室"),
    [published, mode]
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return modeFiltered;
    return modeFiltered.filter(
      (g) =>
        g.title.toLowerCase().includes(needle) ||
        (g.category || "").toLowerCase().includes(needle)
    );
  }, [modeFiltered, q]);

  // Sort by recents-first, falling back to created_at for un-played games.
  // Slugs with no recent entry sort to the end, by newest created first.
  const sorted = useMemo(() => {
    const recentMap = new Map(recent.map((r, i) => [r.slug, i]));
    return [...filtered].sort((a, b) => {
      const ai = recentMap.has(a.slug) ? recentMap.get(a.slug)! : Infinity;
      const bi = recentMap.has(b.slug) ? recentMap.get(b.slug)! : Infinity;
      if (ai !== bi) return ai - bi;
      return a.created_at < b.created_at ? 1 : -1;
    });
  }, [filtered, recent]);

  // When the user is searching, we never collapse — just show all matches.
  // Otherwise, when total published >= 11 we cap at 9 unless expanded.
  const isSearching = q.trim().length > 0;
  const showExpandButton = !isSearching && sorted.length >= BUTTON_THRESHOLD;

  const visibleGames = useMemo(() => {
    if (!showExpandButton) return sorted;
    if (expanded) return sorted;
    return sorted.slice(0, COLLAPSED_LIMIT);
  }, [sorted, expanded, showExpandButton]);

  // The trailing cell when collapsed is always the expand button (10th slot).
  // When expanded and there are >= 11 games, the very last slot is a collapse
  // button. Otherwise no trailing button is shown.
  const trailing =
    showExpandButton && (!expanded || sorted.length > COLLAPSED_LIMIT)
      ? { expanded }
      : null;

  const hasNothing = sorted.length === 0;

  return (
    <main className="min-h-screen flex flex-col items-center px-4">
      <header className="w-full flex justify-between items-center p-4">
        <span
          className="text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          {sorted.length > 0
            ? isSearching
              ? `搜索结果 ${sorted.length}`
              : expanded
              ? `全部 ${sorted.length} 款`
              : `最近 ${visibleGames.length} / 共 ${sorted.length} 款`
            : ""}
        </span>
        <nav className="flex gap-4 text-sm">
          <Link href="/categories" style={{ color: "var(--text-muted)" }}>
            分类
          </Link>
          <Link href="/leaderboard" style={{ color: "var(--text-muted)" }}>
            排行
          </Link>
          <Link href="/admin" style={{ color: "var(--text-muted)" }}>
            管理
          </Link>
        </nav>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-5xl pb-32">
        <h1
          className="text-4xl font-semibold mb-8 tracking-tight"
          style={{ letterSpacing: "-0.5px" }}
        >
          Awith
          <span style={{ color: "var(--accent)" }}>Games</span>
        </h1>
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setMode("all")}
            className="rounded-full px-4 py-1.5 text-sm transition-colors"
            style={{
              background: mode === "all" ? "var(--accent)" : "var(--bg-elev)",
              color: mode === "all" ? "#111" : "var(--text-muted)",
              border: `1px solid ${mode === "all" ? "var(--accent)" : "var(--border)"}`,
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            全部游戏
          </button>
            <button
              onClick={() => setMode("prototype")}
              className="rounded-full px-4 py-1.5 text-sm transition-colors"
              style={{
                background: mode === "prototype" ? "#5b8cff" : "var(--bg-elev)",
                color: mode === "prototype" ? "#fff" : "var(--text-muted)",
                border: `1px solid ${mode === "prototype" ? "#5b8cff" : "var(--border)"}`,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              V1 精选
            </button>
        </div>
        <SearchBar value={q} onChange={setQ} />
        <section className="mt-10 w-full">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-6 justify-items-center">
            {visibleGames.map((g) => (
              <Link
                key={g.id}
                href={`/game/${g.slug}`}
                className="flex flex-col items-center gap-2 w-24 group"
              >
                <div
                  className="w-20 h-20 rounded-full overflow-hidden transition-transform group-hover:scale-105"
                  style={{
                    border: `2px solid ${accentOf(g.category)}`,
                    background: "var(--bg-elev)",
                    boxShadow: `0 0 0 1px ${accentOf(g.category)}22`,
                  }}
                >
                  {g.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={g.cover_url}
                      alt={g.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      无图
                    </div>
                  )}
                </div>
                <span
                  className="text-xs truncate w-20 text-center"
                  style={{ color: "var(--text)" }}
                >
                  {g.title}
                </span>
              </Link>
            ))}
            {/* Trailing expand/collapse button (only when total >= 11). */}
            {trailing && (
              <button
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                className="flex flex-col items-center gap-2 w-24 group"
                style={{
                  background: "transparent",
                  border: 0,
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                <div
                  className="w-20 h-20 rounded-2xl overflow-hidden transition-transform group-hover:scale-105 flex items-center justify-center"
                  style={{
                    border: "1px solid var(--border)",
                    background: "var(--bg-elev)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center"
                    style={{ background: "#0d0d12" }}
                  >
                    <ExpandIcon expanded={expanded} />
                  </div>
                </div>
                <span
                  className="text-xs truncate w-20 text-center"
                  style={{ color: "var(--text)" }}
                >
                  {expanded ? "收起" : "展开"}
                </span>
              </button>
            )}
            {hasNothing && (
              <p
                className="col-span-full text-center text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                没有找到游戏
              </p>
            )}
          </div>
        </section>
      </div>

      <CustomizePanel />
    </main>
  );
}
