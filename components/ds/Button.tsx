"use client";

import { useState, type CSSProperties, type MouseEventHandler, type ReactNode } from "react";
import { Icon } from "./Icon";

const SIZES = { sm: { h: 32, px: 14, fs: 13, ic: 16 }, md: { h: 40, px: 18, fs: 14, ic: 18 }, lg: { h: 48, px: 24, fs: 15, ic: 18 } };

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger";

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  icon?: string;
  iconRight?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  children?: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: "button" | "submit";
  style?: CSSProperties;
}

export function Button({ variant = "primary", size = "md", icon, iconRight, disabled, fullWidth, children, onClick, type = "button", style }: ButtonProps) {
  const [h, setH] = useState(false);
  const [p, setP] = useState(false);
  const s = SIZES[size];
  const v = {
    primary: { bg: h ? "var(--accent-hover)" : "var(--accent)", fg: "var(--text-on-accent)", bd: "transparent", sh: "var(--shadow-1)" },
    secondary: { bg: h ? "var(--surface-hover)" : "var(--surface-card)", fg: "var(--text-primary)", bd: "var(--border-strong)", sh: "var(--shadow-1)" },
    soft: { bg: h ? "var(--accent-soft-2)" : "var(--accent-soft)", fg: "var(--blue-700)", bd: "transparent", sh: "none" },
    ghost: { bg: h ? "var(--surface-hover)" : "transparent", fg: "var(--text-secondary)", bd: "transparent", sh: "none" },
    danger: { bg: h ? "oklch(0.52 0.17 28)" : "var(--danger)", fg: "#fff", bd: "transparent", sh: "var(--shadow-1)" },
  }[variant];
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => { setH(false); setP(false); }}
      onMouseDown={() => setP(true)}
      onMouseUp={() => setP(false)}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, height: s.h, padding: "0 " + s.px + "px", width: fullWidth ? "100%" : undefined,
        borderRadius: "var(--radius-pill)", border: "1px solid " + v.bd, background: v.bg, color: v.fg, boxShadow: v.sh,
        font: "600 " + s.fs + "px/1 var(--font-sans)", letterSpacing: "-0.005em", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1,
        transform: p && !disabled ? "scale(0.97)" : "none", transition: "background var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)", whiteSpace: "nowrap", ...style,
      }}
    >
      {icon && <Icon name={icon} size={s.ic} />}
      {children}
      {iconRight && <Icon name={iconRight} size={s.ic} />}
    </button>
  );
}
