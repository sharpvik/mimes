import React from "react";
export function ScoreBar({ label, value = 0, max = 1, tone = "accent", showValue = true, format }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const col = { accent: "var(--accent)", success: "var(--success)", warning: "var(--warning)", neutral: "var(--ink-3)" }[tone] || tone;
  const txt = format ? format(value) : Math.round(pct * 100) + "%";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      {(label || showValue) && <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        {label && <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)" }}>{label}</span>}
        {showValue && <span style={{ font: "var(--type-meta)", color: "var(--text-primary)" }}>{txt}</span>}
      </div>}
      <div style={{ height: 6, borderRadius: 999, background: "var(--paper-3)", overflow: "hidden" }}>
        <div style={{ width: pct * 100 + "%", height: "100%", borderRadius: 999, background: col, transition: "width var(--dur-slow) var(--ease-out)" }} />
      </div>
    </div>
  );
}