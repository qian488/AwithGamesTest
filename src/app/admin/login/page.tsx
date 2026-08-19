"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (r.ok) router.push("/admin");
    else setErr("密码错误");
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <form
        onSubmit={submit}
        className="rounded-2xl p-6 w-80"
        style={{ background: "var(--bg-elev)", border: "1px solid var(--border)" }}
      >
        <h1 className="text-xl font-semibold mb-4">AwithGames 后台登录</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="管理员密码"
          className="w-full rounded-lg px-3 py-2 mb-3 outline-none"
          style={{
            background: "var(--bg)",
            color: "var(--text)",
            border: "1px solid var(--border)",
          }}
        />
        {err && (
          <p className="text-sm mb-2" style={{ color: "var(--accent)" }}>
            {err}
          </p>
        )}
        <button
          className="w-full rounded-lg py-2 text-sm"
          style={{ background: "var(--accent)", color: "var(--accent-contrast)", cursor: "pointer" }}
        >
          登录
        </button>
      </form>
    </main>
  );
}
