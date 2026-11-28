import React from "react";
import { Icon } from "../actions/Icon.jsx";
export function Toast({ title, message, tone = "neutral", action, onDismiss }) {
  const ic = { neutral: "info", success: "circle-check", warning: "triangle-alert", danger: "circle-alert", loading: "loader-circle" }[tone];
  const col = { neutral: "var(--paper-1)", success: "oklch(0.8 0.12 152)", warning: "oklch(0.85 0.12 85)", danger: "oklch(0.78 0.12 28)", loading: "var(--blue-200)" }[tone];
  return (
    <div role="status" style={{ display: "flex", gap: 12, alignItems: "flex-start", width: 360, maxWidth: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: "var(--radius-lg)", background: "var(--surface-inverse)", color: "var(--paper-1)", boxShadow: "var(--shadow-3)", animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>
      <Icon name={ic} size={18} color={col} style={{ marginTop: 1 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        {title && <span style={{ font: "600 14px/20px var(--font-sans)" }}>{title}</span>}
        {message && <span style={{ font: "400 13px/18px var(--font-sans)", color: "oklch(0.85 0.01 70)" }}>{message}</span>}
      </div>
      {action && <button onClick={action.onClick} style={{ background: "none", border: "none", color: "var(--blue-200)", font: "600 13px/20px var(--font-sans)", cursor: "pointer", padding: 0 }}>{action.label}</button>}
      {onDismiss && <button onClick={onDismiss} aria-label="Dismiss" style={{ background: "none", border: "none", color: "oklch(0.75 0.01 70)", cursor: "pointer", padding: 0, display: "flex" }}><Icon name="x" size={16} /></button>}
    </div>
  );
}