import React from "react";
import { IconButton } from "../actions/IconButton.jsx";
import { Chip } from "../forms/Chip.jsx";
export function Composer({ placeholder = "Ask anything…", suggestions = [], onSend, disabled }) {
  const [v, setV] = React.useState(""); const [f, setF] = React.useState(false);
  const send = (t) => { const s = (t ?? v).trim(); if (!s || disabled) return; onSend && onSend(s); setV(""); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {suggestions.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {suggestions.map(s => <Chip key={s} size="sm" onClick={() => send(s)}>{s}</Chip>)}
      </div>}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, padding: "8px 8px 8px 18px", background: "var(--surface-card)", borderRadius: 24,
        border: "1px solid " + (f ? "var(--accent)" : "var(--border-strong)"), boxShadow: f ? "var(--shadow-focus)" : "var(--shadow-2)", transition: "all var(--dur-fast)" }}>
        <textarea rows={1} value={v} placeholder={placeholder} onChange={e => setV(e.target.value)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          style={{ flex: 1, border: "none", outline: "none", resize: "none", background: "transparent", font: "var(--type-body)", color: "var(--text-primary)", padding: "9px 0", maxHeight: 140 }} />
        <IconButton icon="arrow-up" label="Send" variant="primary" disabled={!v.trim() || disabled} onClick={() => send()} />
      </div>
    </div>
  );
}