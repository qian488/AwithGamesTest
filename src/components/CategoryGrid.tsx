"use client";
import Link from "next/link";
import type { Game } from "@/lib/types";

export default function CategoryGrid({ games }: { games: Game[] }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-6 justify-items-center">
      {games.map((g) => (
        <Link
          key={g.id}
          href={`/game/${g.slug}`}
          className="flex flex-col items-center gap-2 w-24 group"
        >
          <div
            className="w-20 h-20 rounded-full overflow-hidden transition-transform group-hover:scale-105"
            style={{
              border: "1px solid var(--border)",
              background: "var(--bg-elev)",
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
    </div>
  );
}
