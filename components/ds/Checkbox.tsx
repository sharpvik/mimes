"use client";

import { Icon } from "./Icon";

export function Checkbox({ checked, onChange, label, description, disabled, ariaLabel }: {
  checked: boolean;
  onChange?: (v: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
      <input type="checkbox" checked={checked} disabled={disabled} aria-label={ariaLabel} onChange={(e) => onChange?.(e.target.checked)}
        style={{ position: "absolute", opacity: 0, width: 1, height: 1, margin: 0 }} />
      <span style={{ width: 20, height: 20, marginTop: 1, borderRadius: 7, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
        background: checked ? "var(--accent)" : "var(--surface-card)", border: "1.5px solid " + (checked ? "var(--accent)" : "var(--border-strong)"), color: "var(--text-on-accent)", transition: "all var(--dur-fast) var(--ease-out)" }}>
        {checked && <Icon name="check" size={14} />}
      </span>
      {(label || description) && (
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {label && <span style={{ font: "var(--type-body-sm)", fontWeight: 500, color: "var(--text-primary)" }}>{label}</span>}
          {description && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{description}</span>}
        </span>
      )}
    </label>
  );
}
