import React from "react";
import { Icon } from "../actions/Icon.jsx";
export function Checkbox({ checked, defaultChecked, onChange, label, description, disabled }) {
  const [inner, setInner] = React.useState(!!defaultChecked);
  const on = checked !== undefined ? checked : inner;
  const toggle = () => { if (disabled) return; setInner(!on); onChange && onChange(!on); };
  return (
    <label onClick={toggle} style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
      <span style={{ width: 20, height: 20, marginTop: 1, borderRadius: 7, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: on ? "var(--accent)" : "var(--surface-card)", border: "1.5px solid " + (on ? "var(--accent)" : "var(--border-strong)"), color: "var(--text-on-accent)", transition: "all var(--dur-fast) var(--ease-out)" }}>
        {on && <Icon name="check" size={14} />}
      </span>
      {(label || description) && <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {label && <span style={{ font: "var(--type-body-sm)", fontWeight: 500, color: "var(--text-primary)" }}>{label}</span>}
        {description && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{description}</span>}
      </span>}
    </label>
  );
}