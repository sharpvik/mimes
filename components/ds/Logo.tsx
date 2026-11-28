/** The Mimes mark: the m drawn as two people side by side, inside a speech bubble. */
export function LogoMark({ size = 30, tone = "blue" }: { size?: number; tone?: "blue" | "ink" | "reversed" }) {
  const bubble = tone === "ink" ? "var(--ink-1)" : tone === "reversed" ? "var(--paper-0)" : "var(--accent)";
  const figure = tone === "ink" ? "var(--paper-1)" : tone === "reversed" ? "var(--accent)" : "#fff";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path fill={bubble} d="M22 4H42A18 18 0 0 1 60 22V34A18 18 0 0 1 42 52H24L13.5 59.2C12.2 60.1 10.5 59 10.8 57.5L12.2 49.4A18 18 0 0 1 4 34V22A18 18 0 0 1 22 4Z" />
      <path fill="none" stroke={figure} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" d="M18 42V32A7 7 0 0 1 32 32V42M32 32A7 7 0 0 1 46 32V42" />
      <circle cx={25} cy={14.5} r={3.75} fill={figure} />
      <circle cx={39} cy={14.5} r={3.75} fill={figure} />
    </svg>
  );
}

/** Mark plus the Figtree ExtraBold wordmark. `size` is the wordmark's font size. */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span role="img" aria-label="Mimes" style={{ display: "inline-flex", alignItems: "center", gap: size / 3 }}>
      <LogoMark size={Math.round(size * 1.25)} />
      <span aria-hidden="true" style={{ font: `800 ${size}px/1 var(--font-sans)`, letterSpacing: "-0.04em", color: "var(--ink-1)", paddingBottom: size / 8 }}>mimes</span>
    </span>
  );
}
