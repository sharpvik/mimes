"use client";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

// The strip scrolls sideways when it doesn't fit, and never up and down:
// overflow-x alone makes the y axis scrollable too, so it's clipped
// explicitly, and nothing inside may stick out past the strip's height. The
// line variant's baseline is an inset shadow the active underline paints
// over, and focus rings sit inside each tab so the clipping can't cut them.
export function Tabs({ items, value, onChange, variant = "pill" }: { items: TabItem[]; value: string; onChange?: (v: string) => void; variant?: "pill" | "line" }) {
  const line = variant === "line";
  return (
    <div role="tablist" style={{ display: "inline-flex", gap: line ? 12 : 2, padding: line ? 0 : 3, margin: line ? "0 -4px" : 0, background: line ? "transparent" : "var(--paper-2)", borderRadius: line ? 0 : 999,
      boxShadow: line ? "inset 0 -1px 0 var(--border-subtle)" : "none", maxWidth: line ? "calc(100% + 8px)" : "100%", overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none" }}>
      {items.map((it) => {
        const on = it.value === value;
        const count = it.count != null && <span style={{ marginLeft: 6, color: "var(--text-tertiary)", fontWeight: 500 }}>{it.count}</span>;
        return variant === "pill" ? (
          <button key={it.value} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(it.value)}
            style={{ height: 32, padding: "0 14px", borderRadius: 999, border: "none", cursor: "pointer", font: "600 13px/1 var(--font-sans)", whiteSpace: "nowrap", outlineOffset: -2,
              background: on ? "var(--surface-card)" : "transparent", color: on ? "var(--text-primary)" : "var(--text-tertiary)", boxShadow: on ? "var(--shadow-1)" : "none", transition: "all var(--dur-fast) var(--ease-out)" }}>
            {it.label}{count}
          </button>
        ) : (
          <button key={it.value} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(it.value)}
            style={{ height: 40, padding: "0 4px", border: "none", borderBottom: "2px solid " + (on ? "var(--accent)" : "transparent"), background: "none", cursor: "pointer", font: "600 14px/1 var(--font-sans)", whiteSpace: "nowrap", outlineOffset: -2, flexShrink: 0, color: on ? "var(--text-primary)" : "var(--text-tertiary)" }}>
            {it.label}{count}
          </button>
        );
      })}
    </div>
  );
}
