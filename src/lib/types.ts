export type GameStatus = "draft" | "published";

export interface Game {
  id: string;
  slug: string;
  title: string;
  cover_url: string;
  game_url: string;
  category: string;
  status: GameStatus;
  created_at: string;
}
