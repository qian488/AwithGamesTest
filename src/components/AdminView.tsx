"use client";
import { useState } from "react";
import Link from "next/link";
import type { Game } from "@/lib/types";

export default function AdminView({ games: initial }: { games: Game[] }) {
  const [games, setGames] = useState(initial);
  const [form, setForm] = useState<Partial<Game>>({
    title: "",
    slug: "",
    cover_url: "",
    game_url: "",
    category: "",
    status: "published",
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  async function save() {
    if (!form.title || !form.game_url) {
      alert("标题和游戏链接必填");
      return;
    }
    if (editingId) {
      const r = await fetch(`/api/games/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const g = await r.json();
      setGames((gs) => gs.map((x) => (x.id === g.id ? g : x)));
    } else {
      const r = await fetch(`/api/games`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const g = await r.json();
      setGames((gs) => [g, ...gs]);
    }
    reset();
  }

  function edit(g: Game) {
    setEditingId(g.id);
    setForm(g);
  }

  function reset() {
    setEditingId(null);
    setForm({
      title: "",
      slug: "",
      cover_url: "",
      game_url: "",
      category: "",
      status: "published",
    });
  }

  async function del(id: string) {
    if (!confirm("确认删除？")) return;
    await fetch(`/api/games/${id}`, { method: "DELETE" });
    setGames((gs) => gs.filter((x) => x.id !== id));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    location.href = "/admin/login";
  }

  return (
    <main
      className="min-h-screen p-6 max-w-4xl mx-auto"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">AwithGames 后台</h1>
        <button onClick={logout} className="text-sm" style={{ color: "var(--text-muted)", cursor: "pointer" }}>
          退出
        </button>
      </div>

      <div
        className="rounded-2xl p-4 mb-6"
        style={{ background: "var(--bg-elev)", border: "1px solid var(--border)" }}
      >
        <h2 className="mb-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {editingId ? "编辑游戏" : "新增游戏"}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="标题" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} />
          <Field label="分类" value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
          <Field label="Slug(留空自动)" value={form.slug} onChange={(v) => setForm((f) => ({ ...f, slug: v }))} />
          <Field label="封面图 URL" value={form.cover_url} onChange={(v) => setForm((f) => ({ ...f, cover_url: v }))} />
          <Field label="游戏链接(本地路径或外链)" value={form.game_url} onChange={(v) => setForm((f) => ({ ...f, game_url: v }))} />
          <label className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
            <input
              type="checkbox"
              checked={form.status === "published"}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.checked ? "published" : "draft" }))
              }
            />
            发布(否则为草稿)
          </label>
        </div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={save}
            className="rounded-lg px-4 py-2 text-sm"
            style={{ background: "var(--accent)", color: "var(--accent-contrast)", cursor: "pointer" }}
          >
            {editingId ? "保存" : "添加"}
          </button>
          {editingId && (
            <button
              onClick={reset}
              className="rounded-lg px-4 py-2 text-sm"
              style={{ border: "1px solid var(--border)", cursor: "pointer" }}
            >
              取消
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {games.map((g) => (
          <div
            key={g.id}
            className="flex items-center gap-3 rounded-xl p-3"
            style={{ background: "var(--bg-elev)", border: "1px solid var(--border)" }}
          >
            <div
              className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0"
              style={{ background: "#000" }}
            >
              {g.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.cover_url} alt="" className="w-full h-full object-cover" />
              ) : null}
            </div>
            <div className="flex-1 min-w-0">
              <div className="truncate">
                {g.title}{" "}
                <span
                  className="text-xs"
                  style={{ color: g.status === "published" ? "var(--accent)" : "var(--text-muted)" }}
                >
                  [{g.status === "published" ? "已发布" : "草稿"}]
                </span>
              </div>
              <div className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                {g.game_url}
              </div>
            </div>
            <Link href={`/game/${g.slug}`} className="text-sm" style={{ color: "var(--accent)" }}>
              预览
            </Link>
            <button onClick={() => edit(g)} className="text-sm" style={{ color: "var(--text-muted)", cursor: "pointer" }}>
              编辑
            </button>
            <button onClick={() => del(g.id)} className="text-sm" style={{ color: "var(--accent)", cursor: "pointer" }}>
              删除
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
      {label}
      <input
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg px-3 py-2 text-sm outline-none"
        style={{
          background: "var(--bg)",
          color: "var(--text)",
          border: "1px solid var(--border)",
        }}
      />
    </label>
  );
}
