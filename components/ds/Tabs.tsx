"use client";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export function Tabs({ items, value, onChange, variant = "pill" }: { items: TabItem[]; value: string; onChange?: (v: string) => void; variant?: "pill" | "line" }) {
  return (
    <div role="tablist" style={{ display: "inline-flex", gap: variant === "pill" ? 2 : 20, padding: variant === "pill" ? 3 : 0, background: variant === "pill" ? "var(--paper-2)" : "transparent", borderRadius: variant === "pill" ? 999 : 0, borderBottom: variant === "line" ? "1px solid var(--border-subtle)" : "none", maxWidth: "100%", overflowX: "auto" }}>
      {items.map((it) => {
        const on = it.value === value;
        const count = it.count != null && <span style={{ marginLeft: 6, color: "var(--text-tertiary)", fontWeight: 500 }}>{it.count}</span>;
        return variant === "pill" ? (
          <button key={it.value} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(it.value)}
            style={{ height: 32, padding: "0 14px", borderRadius: 999, border: "none", cursor: "pointer", font: "600 13px/1 var(--font-sans)", whiteSpace: "nowrap",
              background: on ? "var(--surface-card)" : "transparent", color: on ? "var(--text-primary)" : "var(--text-tertiary)", boxShadow: on ? "var(--shadow-1)" : "none", transition: "all var(--dur-fast) var(--ease-out)" }}>
            {it.label}{count}
          </button>
        ) : (
          <button key={it.value} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(it.value)}
            style={{ height: 40, padding: 0, marginBottom: -1, border: "none", borderBottom: "2px solid " + (on ? "var(--accent)" : "transparent"), background: "none", cursor: "pointer", font: "600 14px/1 var(--font-sans)", whiteSpace: "nowrap", color: on ? "var(--text-primary)" : "var(--text-tertiary)" }}>
            {it.label}{count}
          </button>
        );
      })}
    </div>
  );
}
