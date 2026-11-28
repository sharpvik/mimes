import React from "react";
const TINTS = ["peach", "sky", "sage", "lilac", "butter", "rose"];
function hash(s) { let h = 0; for (let i = 0; i < (s || "").length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
export function PersonaAvatar({ name = "", src, size = 48, tint, status, ring }) {
  const t = tint || TINTS[hash(name) % TINTS.length];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  return (
    <span style={{ position: "relative", width: size, height: size, flexShrink: 0, display: "inline-flex" }}>
      <span style={{ width: size, height: size, borderRadius: "50%", overflow: "hidden", display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: "var(--tint-" + t + ")", color: "var(--tint-" + t + "-ink)", font: "700 " + Math.round(size * 0.36) + "px/1 var(--font-sans)", letterSpacing: "-0.01em",
        boxShadow: ring ? "0 0 0 2px var(--surface-card), 0 0 0 4px var(--accent)" : "inset 0 0 0 1px oklch(0.3 0.03 60 / 0.06)" }}>
        {src ? <img src={src} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
      </span>
      {status && <span style={{ position: "absolute", right: size > 40 ? 1 : -1, bottom: size > 40 ? 1 : -1, width: Math.max(10, size * 0.22), height: Math.max(10, size * 0.22), borderRadius: "50%", border: "2px solid var(--surface-card)", boxSizing: "border-box",
        background: status === "online" ? "var(--success)" : status === "typing" ? "var(--accent)" : "var(--ink-4)" }} />}
    </span>
  );
}