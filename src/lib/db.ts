import fs from "fs";
import path from "path";
import type { Game } from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "games.json");

function readAll(): Game[] {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw) as Game[];
  } catch {
    return [];
  }
}

function writeAll(games: Game[]) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(games, null, 2), "utf-8");
}

export function getAllGames(): Game[] {
  return readAll().sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function getGameBySlug(slug: string): Game | undefined {
  return readAll().find((g) => g.slug === slug);
}

export function getGameById(id: string): Game | undefined {
  return readAll().find((g) => g.id === id);
}

export function createGame(input: Omit<Game, "id" | "created_at">): Game {
  const games = readAll();
  const game: Game = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  games.push(game);
  writeAll(games);
  return game;
}

export function updateGame(id: string, patch: Partial<Game>): Game | undefined {
  const games = readAll();
  const i = games.findIndex((g) => g.id === id);
  if (i === -1) return undefined;
  games[i] = {
    ...games[i],
    ...patch,
    id: games[i].id,
    created_at: games[i].created_at,
  };
  writeAll(games);
  return games[i];
}

export function deleteGame(id: string): boolean {
  const games = readAll();
  const next = games.filter((g) => g.id !== id);
  if (next.length === games.length) return false;
  writeAll(next);
  return true;
}
