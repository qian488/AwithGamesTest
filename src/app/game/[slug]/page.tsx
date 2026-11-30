import { notFound } from "next/navigation";
import fs from "fs";
import path from "path";
import Link from "next/link";
import { getGameBySlug } from "@/lib/db";
import GameFrame from "@/components/GameFrame";
import GameIntro from "@/components/GameIntro";
import PlayTracker from "@/components/PlayTracker";

export const dynamic = "force-dynamic";

function getIntro(slug: string) {
  try {
    const p = path.join(process.cwd(), "data/game_intros.json");
    const all = JSON.parse(fs.readFileSync(p, "utf8"));
    return all[slug] || null;
  } catch {
    return null;
  }
}

// 分类强调色，与封面主题配色一致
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

export default async function GamePage({
  params,
}: {
  params: { slug: string };
}) {
  const game = await getGameBySlug(params.slug);
  if (!game || game.status !== "published") notFound();

  const accent = CAT_ACCENT[game.category] || "#5b8cff";
  const intro = getIntro(game.slug);

  return (
    <main
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", borderTop: `3px solid ${accent}` }}
    >
      <PlayTracker slug={game.slug} />
      <header
        className="flex items-center justify-between p-4"
        style={{ borderBottom: `1px solid ${accent}55` }}
      >
        <Link
          href="/"
          className="text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          ← AwithGames
        </Link>
        <h1
          className="text-lg font-medium"
          style={{ color: accent }}
        >
          {game.title}
        </h1>
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ color: accent, border: `1px solid ${accent}66` }}
          >
            {game.category}
          </span>
          <GameIntro
            slug={game.slug}
            title={game.title}
            category={game.category}
            accent={accent}
            intro={intro}
          />
        </div>
      </header>
      <div className="flex-1 relative">
        <GameFrame slug={game.slug} url={game.game_url} title={game.title} />
      </div>
    </main>
  );
}
