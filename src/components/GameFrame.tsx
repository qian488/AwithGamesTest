"use client";
import { useEffect, useRef, useState } from "react";
import { recordScore } from "@/lib/scores";

export default function GameFrame({
  slug,
  url,
  title,
}: {
  slug: string;
  url: string;
  title: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function onMsg(e: MessageEvent) {
      const data = e.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "awith-score" && typeof data.score === "number") {
        recordScore(slug, data.score);
      } else if (
        data.type === "awith-gameover" ||
        data.type === "awith-end"
      ) {
        // optional: keep an end marker; we don't persist it, just log
        // (kept here for future hooks)
      }
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [slug]);

  function fullscreen() {
    const el = ref.current;
    if (el && el.requestFullscreen) el.requestFullscreen();
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex justify-end p-2 gap-2">
        <button
          onClick={fullscreen}
          className="rounded px-3 py-1 text-sm"
          style={{
            background: "var(--bg-elev)",
            color: "var(--text)",
            border: "1px solid var(--border)",
            cursor: "pointer",
          }}
        >
          全屏
        </button>
      </div>
      <iframe
        ref={ref}
        src={url}
        title={title}
        onLoad={() => setLoaded(true)}
        className="flex-1 w-full border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock"
        style={{ background: "#000" }}
      />
      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ color: "var(--text-muted)" }}
        >
          加载中…
        </div>
      )}
    </div>
  );
}
