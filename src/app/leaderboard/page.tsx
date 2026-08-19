import Link from "next/link";
import LeaderboardClient from "@/components/LeaderboardClient";
import { getAllGames } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function LeaderboardPage() {
  // Provide slug → title/category map so client can render game names.
  const games = getAllGames().filter((g) => g.status === "published");
  const meta: Record<string, { title: string; category: string }> = {};
  for (const g of games) {
    meta[g.slug] = { title: g.title, category: g.category || "未分类" };
  }

  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          ← AwithGames
        </Link>
        <h1
          className="text-xl font-medium"
          style={{ color: "var(--text)" }}
        >
          排行榜
        </h1>
        <span style={{ width: 64 }} />
      </header>

      <p
        className="text-sm mb-4"
        style={{ color: "var(--text-muted)" }}
      >
        基于本机 localStorage 记录的最高分。游玩后游戏结束时会自动提交分数。
      </p>

      <LeaderboardClient meta={meta} />
    </main>
  );
}
