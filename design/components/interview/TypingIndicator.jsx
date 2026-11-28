import React from "react";
import { PersonaAvatar } from "../persona/PersonaAvatar.jsx";
export function TypingIndicator({ name = "", src }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
      <PersonaAvatar name={name} src={src} size={32} />
      <div style={{ display: "flex", gap: 4, padding: "14px 16px", borderRadius: 20, borderBottomLeftRadius: 6, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-1)" }}>
        {[0, 1, 2].map(i => <span key={i} style={{ width: 7, height: 7, borderRadius: 999, background: "var(--ink-3)", animation: "mimes-bounce 1.2s " + i * 0.15 + "s infinite var(--ease-in-out)" }} />)}
      </div>
      <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", paddingBottom: 10 }}>{name.split(" ")[0]} is thinking…</span>
    </div>
  );
}