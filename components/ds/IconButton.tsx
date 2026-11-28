"use client";

import { useState, type CSSProperties, type MouseEventHandler } from "react";
import { Icon } from "./Icon";

export function IconButton({ icon, label, variant = "ghost", size = "md", active, onClick, disabled, type = "button", style, expanded, controls }: {
  icon: string;
  label: string;
  variant?: "ghost" | "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  active?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  type?: "button" | "submit";
  style?: CSSProperties;
  /** For a button that opens something: whether it's open, and its id. */
  expanded?: boolean;
  controls?: string;
}) {
  const [h, setH] = useState(false);
  const d = size === "sm" ? 32 : size === "lg" ? 48 : 40;
  const bg = variant === "primary" ? (h ? "var(--accent-hover)" : "var(--accent)") : variant === "secondary" ? (h ? "var(--surface-hover)" : "var(--surface-card)") : active ? "var(--surface-pressed)" : h ? "var(--surface-hover)" : "transparent";
  return (
    <button
      type={type}
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={controls}
      title={label}
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        width: d, height: d, borderRadius: "var(--radius-pill)", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0,
        border: variant === "secondary" ? "1px solid var(--border-strong)" : "1px solid transparent", background: bg,
        color: variant === "primary" ? "var(--text-on-accent)" : active ? "var(--text-primary)" : "var(--text-secondary)",
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1, transition: "background var(--dur-fast) var(--ease-out)", flexShrink: 0, ...style,
      }}
    >
      <Icon name={icon} size={size === "sm" ? 16 : 18} />
    </button>
  );
}
