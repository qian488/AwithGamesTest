"use client";
import { useEffect, useRef, useState } from "react";

type Intro = {
  background?: string;
  rules?: string;
  controls?: string;
};

const STORAGE_PREFIX = "awith-intro-seen-";

export default function GameIntro({
  slug,
  title,
  category,
  accent,
  intro,
}: {
  slug: string;
  title: string;
  category: string;
  accent: string;
  intro?: Intro | null;
}) {
  const bg = intro?.background || `《${title}》是一款在线小游戏，打开即玩。`;
  const rules = intro?.rules || "按照游戏内的指引操作，达成目标即可。";
  const controls = intro?.controls || "鼠标点击或触屏点按即可操作。";

  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const storageKey = STORAGE_PREFIX + slug;

  // First-visit auto open (once, remembered in localStorage)
  useEffect(() => {
    let seen = false;
    try {
      seen = !!localStorage.getItem(storageKey);
    } catch {}
    if (!seen) setOpen(true);
  }, [storageKey]);

  // Esc to close + simple focus trap while open
  useEffect(() => {
    if (!open) return;
    const prevActive = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevActive?.focus?.();
    };
  }, [open]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {}
  }

  function openManual() {
    setOpen(true);
  }

  const sectionStyle: React.CSSProperties = {
    marginBottom: 14,
  };
  const headStyle: React.CSSProperties = {
    fontSize: 13,
    fontWeight: 600,
    color: accent,
    marginBottom: 4,
    letterSpacing: 0.5,
  };
  const bodyStyle: React.CSSProperties = {
    fontSize: 14,
    lineHeight: 1.6,
    color: "var(--text)",
  };

  return (
    <>
      <button
        onClick={openManual}
        className="rounded px-3 py-1 text-sm"
        style={{
          background: "var(--bg-elev)",
          color: "var(--text)",
          border: `1px solid ${accent}66`,
          cursor: "pointer",
        }}
        aria-label="查看玩法说明"
      >
        玩法说明
      </button>

      {open && (
        <div
          onClick={close}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 50,
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${title} 玩法说明`}
            onClick={(e) => e.stopPropagation()}
            tabIndex={-1}
            style={{
              position: "relative",
              width: "min(480px, 92vw)",
              maxHeight: "85vh",
              overflowY: "auto",
              background: "var(--bg-elev)",
              border: `1px solid ${accent}55`,
              borderRadius: 14,
              boxShadow: "0 10px 40px rgba(0,0,0,0.45)",
              padding: "22px 22px 18px",
              outline: "none",
            }}
          >
            <button
              ref={closeBtnRef}
              onClick={close}
              aria-label="关闭"
              style={{
                position: "absolute",
                top: 10,
                right: 12,
                background: "transparent",
                border: "none",
                color: "var(--text-muted)",
                fontSize: 22,
                lineHeight: 1,
                cursor: "pointer",
              }}
            >
              ×
            </button>

            <div style={{ marginBottom: 16 }}>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: accent,
                  margin: 0,
                }}
              >
                {title}
              </h2>
              {category && (
                <span
                  style={{
                    fontSize: 12,
                    color: accent,
                    border: `1px solid ${accent}66`,
                    borderRadius: 999,
                    padding: "1px 8px",
                    marginLeft: 8,
                    verticalAlign: "middle",
                  }}
                >
                  {category}
                </span>
              )}
            </div>

            <div style={sectionStyle}>
              <div style={headStyle}>背景</div>
              <div style={bodyStyle}>{bg}</div>
            </div>
            <div style={sectionStyle}>
              <div style={headStyle}>玩法规则</div>
              <div style={bodyStyle}>{rules}</div>
            </div>
            <div style={sectionStyle}>
              <div style={headStyle}>操作方式</div>
              <div style={bodyStyle}>{controls}</div>
            </div>

            <div style={{ textAlign: "right", marginTop: 4 }}>
              <button
                onClick={close}
                style={{
                  background: accent,
                  color: "#111",
                  border: "none",
                  borderRadius: 10,
                  padding: "8px 18px",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                开始游戏
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
