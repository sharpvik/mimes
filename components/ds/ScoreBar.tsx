export function ScoreBar({ label, value = 0, max = 1, tone = "accent", showValue = true }: {
  label?: string;
  value?: number;
  max?: number;
  tone?: "accent" | "success" | "warning" | "neutral";
  showValue?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, value / max));
  const col = { accent: "var(--accent)", success: "var(--success)", warning: "var(--warning)", neutral: "var(--ink-3)" }[tone];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      {(label || showValue) && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          {label && <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)" }}>{label}</span>}
          {showValue && <span style={{ font: "var(--type-meta)", color: "var(--text-primary)" }}>{Math.round(pct * 100)}%</span>}
        </div>
      )}
      <div style={{ height: 6, borderRadius: 999, background: "var(--paper-3)", overflow: "hidden" }}>
        <div style={{ width: pct * 100 + "%", height: "100%", borderRadius: 999, background: col, transition: "width var(--dur-slow) var(--ease-out)" }} />
      </div>
    </div>
  );
}
