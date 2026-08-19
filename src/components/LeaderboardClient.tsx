"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readAllScores, clearScores, type ScoreEntry } from "@/lib/scores";

type MetaMap = Record<string, { title: string; category: string }>;

function fmtTime(t: number) {
  if (!t) return "—";
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function LeaderboardClient({ meta }: { meta: MetaMap }) {
  const [scores, setScores] = useState<ScoreEntry[]>([]);

  useEffect(() => {
    setScores(readAllScores());
    function refresh() {
      setScores(readAllScores());
    }
    window.addEventListener("awith-score-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("awith-score-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (scores.length === 0) {
    return (
      <div
        className="rounded-xl p-6 text-center text-sm"
        style={{
          background: "var(--bg-elev)",
          border: "1px solid var(--border)",
          color: "var(--text-muted)",
        }}
      >
        还没有分数记录。打开任意一款游戏并玩到结束即可上榜。
      </div>
    );
  }

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: "var(--bg-elev)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="grid grid-cols-12 px-4 py-2 text-xs"
        style={{
          color: "var(--text-muted)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <span className="col-span-1">#</span>
        <span className="col-span-5">游戏</span>
        <span className="col-span-2 text-right">最高</span>
        <span className="col-span-2 text-right">最新</span>
        <span className="col-span-2 text-right">次数</span>
      </div>
      {scores.map((s, i) => {
        const m = meta[s.slug];
        return (
          <Link
            key={s.slug}
            href={`/game/${s.slug}`}
            className="grid grid-cols-12 px-4 py-3 text-sm transition-colors"
            style={{
              color: "var(--text)",
              borderTop:
                i === 0 ? undefined : "1px solid var(--border)",
            }}
          >
            <span
              className="col-span-1"
              style={{
                color:
                  i === 0
                    ? "var(--accent)"
                    : "var(--text-muted)",
              }}
            >
              {i + 1}
            </span>
            <span className="col-span-5 truncate">
              {m?.title || s.slug}
              {m?.category ? (
                <span
                  className="ml-2 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  {m.category}
                </span>
              ) : null}
            </span>
            <span
              className="col-span-2 text-right tabular-nums"
              style={{
                color: i === 0 ? "var(--accent)" : "var(--text)",
              }}
            >
              {s.best}
            </span>
            <span
              className="col-span-2 text-right tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {s.latest}
            </span>
            <span
              className="col-span-2 text-right tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {s.plays}
            </span>
          </Link>
        );
      })}
      <div
        className="flex justify-between items-center px-4 py-2 text-xs"
        style={{
          color: "var(--text-muted)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <span>最后更新：{fmtTime(scores[0]?.updatedAt)}</span>
        <button
          onClick={() => {
            if (confirm("确定清空本机的所有分数记录？")) clearScores();
          }}
          className="rounded px-2 py-1"
          style={{
            background: "transparent",
            border: "1px solid var(--border)",
            color: "var(--text-muted)",
            cursor: "pointer",
          }}
        >
          清空
        </button>
      </div>
    </div>
  );
}
