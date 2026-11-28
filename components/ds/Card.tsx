"use client";

import { useState, type CSSProperties, type MouseEventHandler, type ReactNode } from "react";

export function Card({ children, padding = 20, interactive, selected, onClick, tone = "default", style, className }: {
  children?: ReactNode;
  padding?: number | string;
  interactive?: boolean;
  selected?: boolean;
  onClick?: MouseEventHandler<HTMLDivElement>;
  tone?: "default" | "sunken" | "accent";
  style?: CSSProperties;
  className?: string;
}) {
  const [h, setH] = useState(false);
  const bg = tone === "sunken" ? "var(--bg-sunken)" : tone === "accent" ? "var(--accent-soft)" : "var(--surface-card)";
  return (
    <div
      className={className}
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        background: bg, borderRadius: "var(--radius-lg)", padding, border: "1px solid " + (selected ? "var(--accent)" : tone === "sunken" ? "transparent" : "var(--border-subtle)"),
        boxShadow: selected ? "var(--shadow-focus)" : tone === "sunken" ? "none" : interactive && h ? "var(--shadow-2)" : "var(--shadow-1)",
        transform: interactive && h ? "translateY(-2px)" : "none", transition: "box-shadow var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)",
        cursor: interactive ? "pointer" : undefined, minWidth: 0, ...style,
      }}
    >
      {children}
    </div>
  );
}
