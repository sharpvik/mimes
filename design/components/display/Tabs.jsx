import React from "react";
export function Tabs({ items = [], value, onChange, variant = "pill" }) {
  return (
    <div role="tablist" style={{ display: "inline-flex", gap: variant === "pill" ? 2 : 20, padding: variant === "pill" ? 3 : 0, background: variant === "pill" ? "var(--paper-2)" : "transparent", borderRadius: 999, borderBottom: variant === "line" ? "1px solid var(--border-subtle)" : "none" }}>
      {items.map(it => {
        const id = typeof it === "string" ? it : it.value; const label = typeof it === "string" ? it : it.label; const on = id === value;
        return variant === "pill" ? (
          <button key={id} role="tab" aria-selected={on} onClick={() => onChange && onChange(id)}
            style={{ height: 32, padding: "0 14px", borderRadius: 999, border: "none", cursor: "pointer", font: "600 13px/1 var(--font-sans)",
              background: on ? "var(--surface-card)" : "transparent", color: on ? "var(--text-primary)" : "var(--text-tertiary)", boxShadow: on ? "var(--shadow-1)" : "none", transition: "all var(--dur-fast) var(--ease-out)" }}>
            {label}{it.count != null && <span style={{ marginLeft: 6, color: "var(--text-tertiary)", fontWeight: 500 }}>{it.count}</span>}
          </button>
        ) : (
          <button key={id} role="tab" aria-selected={on} onClick={() => onChange && onChange(id)}
            style={{ height: 40, padding: 0, marginBottom: -1, border: "none", borderBottom: "2px solid " + (on ? "var(--accent)" : "transparent"), background: "none", cursor: "pointer", font: "600 14px/1 var(--font-sans)", color: on ? "var(--text-primary)" : "var(--text-tertiary)" }}>
            {label}{it.count != null && <span style={{ marginLeft: 6, color: "var(--text-tertiary)", fontWeight: 500 }}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}