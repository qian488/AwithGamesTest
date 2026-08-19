import Link from "next/link";
import { getAllGames } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function CategoriesPage() {
  const games = getAllGames().filter((g) => g.status === "published");
  const counts = new Map<string, number>();
  for (const g of games) {
    counts.set(g.category || "未分类", (counts.get(g.category || "未分类") ?? 0) + 1);
  }
  const list = Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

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
        <h1 className="text-xl font-medium" style={{ color: "var(--text)" }}>
          游戏分类
        </h1>
        <span style={{ width: 64 }} />
      </header>

      <p
        className="text-sm mb-4"
        style={{ color: "var(--text-muted)" }}
      >
        共 {games.length} 款游戏，{list.length} 个分类
      </p>

      <ul className="flex flex-col gap-2">
        {list.map((c) => {
          const slug = encodeURIComponent(c.name);
          return (
            <li key={c.name}>
              <Link
                href={`/category/${slug}`}
                className="flex items-center justify-between rounded-xl px-4 py-3 transition-colors"
                style={{
                  background: "var(--bg-elev)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                }}
              >
                <span className="text-base">{c.name}</span>
                <span
                  className="text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  {c.count} 款
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
