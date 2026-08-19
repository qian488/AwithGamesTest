import { NextRequest, NextResponse } from "next/server";
import { getGameById, updateGame, deleteGame } from "@/lib/db";
import { isAuthed } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = getGameById(params.id);
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(g);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const patch = await req.json();
  const g = updateGame(params.id, patch);
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(g);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const ok = deleteGame(params.id);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
