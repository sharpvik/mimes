import React from "react";
import { PersonaAvatar } from "../persona/PersonaAvatar.jsx";
export function ChatMessage({ role = "persona", name, src, children, time, showAvatar = true }) {
  const me = role === "user";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexDirection: me ? "row-reverse" : "row", animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>
      {!me && (showAvatar ? <PersonaAvatar name={name || ""} src={src} size={32} /> : <span style={{ width: 32, flexShrink: 0 }} />)}
      <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: me ? "flex-end" : "flex-start", maxWidth: "min(560px, 78%)" }}>
        {!me && showAvatar && name && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", paddingLeft: 4 }}>{name}</span>}
        <div style={{ padding: "11px 16px", borderRadius: 20, borderBottomLeftRadius: me ? 20 : 6, borderBottomRightRadius: me ? 6 : 20,
          background: me ? "var(--accent)" : "var(--surface-card)", color: me ? "var(--text-on-accent)" : "var(--text-primary)",
          border: me ? "none" : "1px solid var(--border-subtle)", boxShadow: me ? "none" : "var(--shadow-1)", font: "var(--type-body)", textWrap: "pretty", whiteSpace: "pre-wrap" }}>
          {children}
        </div>
        {time && <span style={{ font: "var(--type-meta)", color: "var(--text-disabled)", padding: "0 4px" }}>{time}</span>}
      </div>
    </div>
  );
}