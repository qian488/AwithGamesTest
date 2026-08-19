import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllGames } from "@/lib/db";
import type { Game } from "@/lib/types";
import CategoryGrid from "@/components/CategoryGrid";

export const dynamic = "force-dynamic";

export default function CategoryPage({
  params,
}: {
  params: { name: string };
}) {
  const decoded = decodeURIComponent(params.name);
  const all: Game[] = getAllGames();
  const games = all.filter(
    (g) =>
      g.status === "published" &&
      (g.category || "未分类") === decoded
  );
  if (games.length === 0) notFound();

  return (
    <main className="min-h-screen px-4 py-8 max-w-5xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <Link
          href="/categories"
          className="text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          ← 分类
        </Link>
        <h1
          className="text-xl font-medium"
          style={{ color: "var(--text)" }}
        >
          {decoded}
        </h1>
        <span
          className="text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          {games.length} 款
        </span>
      </header>

      <CategoryGrid games={games} />
    </main>
  );
}
