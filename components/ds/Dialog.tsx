"use client";

import type { ReactNode } from "react";
import { IconButton } from "./IconButton";

export function Dialog({ open, onClose, title, description, children, footer, width = 480 }: {
  open: boolean;
  onClose?: () => void;
  title?: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "var(--scrim)", backdropFilter: "blur(var(--blur-overlay))", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, zIndex: 100 }}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: width, background: "var(--surface-card)", borderRadius: "var(--radius-xl)", boxShadow: "var(--shadow-3)", padding: 28, display: "flex", flexDirection: "column", gap: 20, animation: "mimes-pop var(--dur-base) var(--ease-out)" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            {title && <h2 style={{ margin: 0, font: "var(--type-h3)", color: "var(--text-primary)", letterSpacing: "var(--tracking-snug)" }}>{title}</h2>}
            {description && <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{description}</p>}
          </div>
          {onClose && <IconButton icon="x" label="Close" size="sm" onClick={onClose} />}
        </div>
        {children}
        {footer && <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>{footer}</div>}
      </div>
    </div>
  );
}
