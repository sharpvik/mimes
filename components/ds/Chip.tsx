"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Chip({ children, icon, selected, onClick, size = "md", disabled }: {
  children?: ReactNode;
  icon?: string;
  selected?: boolean;
  onClick?: () => void;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  const [h, setH] = useState(false);
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={selected} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, height: size === "sm" ? 28 : 34, padding: "0 14px 0 " + (icon ? 10 : 14) + "px", borderRadius: 999,
        border: "1px solid " + (selected ? "var(--accent)" : "var(--border-subtle)"), background: selected ? "var(--accent-soft)" : h ? "var(--surface-hover)" : "var(--surface-card)",
        color: selected ? "var(--blue-700)" : "var(--text-secondary)", font: "500 " + (size === "sm" ? 12 : 13) + "px/1 var(--font-sans)", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.45 : 1, transition: "all var(--dur-fast) var(--ease-out)", whiteSpace: "nowrap" }}>
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  );
}
