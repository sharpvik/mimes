export function ConfidenceMeter({ value = 0, label = "Confidence", compact }: { value?: number; label?: string; compact?: boolean }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const word = pct >= 80 ? "Strong" : pct >= 60 ? "Good" : "Directional";
  const col = pct >= 80 ? "var(--success)" : pct >= 60 ? "var(--accent)" : "var(--warning)";
  return (
    <span title={label + ": " + pct + "% (" + word + ")"} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ display: "inline-flex", gap: 2 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ width: compact ? 4 : 6, height: compact ? 10 : 14, borderRadius: 2, background: pct > i * 20 ? col : "var(--paper-3)" }} />
        ))}
      </span>
      {!compact && (
        <span style={{ display: "inline-flex", gap: 6, alignItems: "baseline" }}>
          <span style={{ font: "var(--type-meta)", color: "var(--text-primary)" }}>{pct}%</span>
          <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{word}</span>
        </span>
      )}
    </span>
  );
}
