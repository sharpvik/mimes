"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Chip } from "./Chip";
import { IconButton } from "./IconButton";
import { PersonaAvatar } from "./PersonaAvatar";

export function ChatMessage({ role = "persona", name, src, children, time, showAvatar = true }: {
  role?: "persona" | "user";
  name?: string;
  src?: string;
  children: ReactNode;
  time?: string;
  showAvatar?: boolean;
}) {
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

export function TypingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 7, height: 7, borderRadius: 999, background: "var(--ink-3)", animation: "mimes-bounce 1.2s " + i * 0.15 + "s infinite var(--ease-in-out)" }} />
      ))}
    </span>
  );
}

export function TypingIndicator({ name = "", src }: { name?: string; src?: string }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
      <PersonaAvatar name={name} src={src} size={32} />
      <div style={{ display: "flex", padding: "14px 16px", borderRadius: 20, borderBottomLeftRadius: 6, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-1)" }}>
        <TypingDots />
      </div>
      <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", paddingBottom: 10 }}>{name.split(" ")[0]} is thinking…</span>
    </div>
  );
}

export function Composer({ placeholder = "Ask anything…", suggestions = [], onSend, disabled }: {
  placeholder?: string;
  suggestions?: string[];
  /** Resolving to false (a failed send) puts the text back, unless something new was typed meanwhile. */
  onSend: (text: string) => void | Promise<boolean | void>;
  disabled?: boolean;
}) {
  const [v, setV] = useState("");
  const [f, setF] = useState(false);
  const send = (t?: string) => {
    const s = (t ?? v).trim();
    if (!s || disabled) return;
    setV("");
    Promise.resolve(onSend(s)).then((ok) => { if (ok === false) setV((cur) => cur || s); });
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {suggestions.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {suggestions.map((s) => <Chip key={s} size="sm" disabled={disabled} onClick={() => send(s)}>{s}</Chip>)}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, padding: "8px 8px 8px 18px", background: "var(--surface-card)", borderRadius: 24,
        border: "1px solid " + (f ? "var(--accent)" : "var(--border-strong)"), boxShadow: f ? "var(--shadow-focus)" : "var(--shadow-2)", transition: "all var(--dur-fast)" }}>
        <textarea rows={1} value={v} placeholder={placeholder} aria-label={placeholder} maxLength={2000} onChange={(e) => setV(e.target.value)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          style={{ flex: 1, border: "none", outline: "none", resize: "none", background: "transparent", font: "var(--type-body)", color: "var(--text-primary)", padding: "9px 0", maxHeight: 140, fieldSizing: "content" } as CSSProperties} />
        <IconButton icon="arrow-up" label="Send" variant="primary" disabled={!v.trim() || disabled} onClick={() => send()} />
      </div>
    </div>
  );
}
