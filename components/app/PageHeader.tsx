import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header style={{ display: "flex", alignItems: "flex-end", gap: 24, flexWrap: "wrap", marginBottom: 28 }}>
      <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 6 }}>
        {eyebrow && <span style={{ font: "600 13px/18px var(--font-sans)", color: "var(--accent)" }}>{eyebrow}</span>}
        <h1 style={{ margin: 0, font: "var(--type-h1)", letterSpacing: "var(--tracking-tight)", color: "var(--text-primary)", textWrap: "balance" }}>{title}</h1>
        {sub && <p style={{ margin: 0, font: "var(--type-body)", color: "var(--text-secondary)", maxWidth: 620, textWrap: "pretty" }}>{sub}</p>}
      </div>
      {actions && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div>}
    </header>
  );
}

/** Placeholder blocks while a page's data streams in. */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  const bar = (w: number | string, h: number) => <div style={{ width: w, height: h, borderRadius: 10, background: "var(--paper-2)" }} />;
  return (
    <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {bar(80, 14)}
      {bar(360, 36)}
      {bar("60%", 18)}
      <div style={{ height: 14 }} />
      {Array.from({ length: rows }, (_, i) => <div key={i}>{bar("100%", 96)}</div>)}
    </div>
  );
}

/** A centered note for empty and error states. */
export function Notice({ icon, title, children, actions, tone = "sunken" }: { icon?: ReactNode; title: string; children?: ReactNode; actions?: ReactNode; tone?: "sunken" | "danger" }) {
  return (
    <div style={{ background: tone === "danger" ? "var(--danger-soft)" : "var(--bg-sunken)", borderRadius: "var(--radius-lg)", padding: "36px 28px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10 }}>
      {icon}
      <div style={{ font: "var(--type-h3)", color: "var(--text-primary)" }}>{title}</div>
      {children && <div style={{ font: "var(--type-body)", color: "var(--text-secondary)", maxWidth: 520, textWrap: "pretty" }}>{children}</div>}
      {actions && <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>{actions}</div>}
    </div>
  );
}
