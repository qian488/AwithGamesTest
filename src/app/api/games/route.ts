import { NextRequest, NextResponse } from "next/server";
import { getAllGames, createGame } from "@/lib/db";
import { isAuthed } from "@/lib/auth";

export async function GET() {
  return NextResponse.json(getAllGames());
}

export async function POST(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { title, slug, cover_url, game_url, category, status } = body;
  if (!title || !game_url) {
    return NextResponse.json(
      { error: "title and game_url required" },
      { status: 400 }
    );
  }
  const game = createGame({
    title,
    slug: slug || title.toLowerCase().replace(/\s+/g, "-"),
    cover_url: cover_url || "",
    game_url,
    category: category || "未分类",
    status: status === "published" ? "published" : "draft",
  });
  return NextResponse.json(game, { status: 201 });
}
