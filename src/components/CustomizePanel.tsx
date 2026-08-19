"use client";
import { useState } from "react";

type Mode = "dark" | "light";

const ACCENTS = [
  { name: "蓝", color: "#5b8cff", contrast: "#ffffff" },
  { name: "青", color: "#1d9e75", contrast: "#ffffff" },
  { name: "紫", color: "#7f77dd", contrast: "#ffffff" },
  { name: "粉", color: "#d4537e", contrast: "#ffffff" },
  { name: "橙", color: "#ef9f27", contrast: "#1a1a1a" },
  { name: "红", color: "#e24b4a", contrast: "#ffffff" },
];

export default function CustomizePanel() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("dark");

  function save(next: { mode?: Mode; color?: string; contrast?: string }) {
    let prev: any = {};
    try {
      const raw = localStorage.getItem("awith-theme");
      if (raw) prev = JSON.parse(raw);
    } catch {}
    const merged = { ...prev, ...next };
    localStorage.setItem("awith-theme", JSON.stringify(merged));
    if (merged.mode === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    if (merged.color) {
      document.documentElement.style.setProperty("--accent", merged.color);
      document.documentElement.style.setProperty(
        "--accent-contrast",
        merged.contrast || "#ffffff"
      );
    }
  }

  function setMode2(m: Mode) {
    setMode(m);
    save({ mode: m });
  }

  function setAccent(a: (typeof ACCENTS)[number]) {
    save({ color: a.color, contrast: a.contrast });
  }

  return (
    <>
      <button
        aria-label="自定义网站"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 w-12 h-12 rounded-full flex items-center justify-center"
        style={{
          background: "var(--bg-elev)",
          border: "1px solid var(--border)",
          color: "var(--text)",
          cursor: "pointer",
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
      {open && (
        <div
          className="fixed bottom-20 right-5 w-64 rounded-2xl p-4"
          style={{
            background: "var(--bg-elev)",
            border: "1px solid var(--border)",
          }}
        >
          <p className="text-sm mb-2" style={{ color: "var(--text)" }}>
            主题
          </p>
          <div className="flex gap-2 mb-4">
            {(["dark", "light"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode2(m)}
                className="flex-1 rounded-lg py-2 text-sm"
                style={{
                  background: mode === m ? "var(--accent)" : "transparent",
                  color: mode === m ? "var(--accent-contrast)" : "var(--text)",
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                }}
              >
                {m === "dark" ? "暗色" : "亮色"}
              </button>
            ))}
          </div>
          <p className="text-sm mb-2" style={{ color: "var(--text)" }}>
            强调色
          </p>
          <div className="flex gap-3 flex-wrap">
            {ACCENTS.map((a) => (
              <button
                key={a.color}
                onClick={() => setAccent(a)}
                title={a.name}
                className="w-8 h-8 rounded-full"
                style={{ background: a.color, border: "2px solid var(--border)", cursor: "pointer" }}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
