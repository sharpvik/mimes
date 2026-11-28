import React from "react";
export function Switch({ checked, defaultChecked, onChange, label, disabled }) {
  const [inner, setInner] = React.useState(!!defaultChecked);
  const on = checked !== undefined ? checked : inner;
  const toggle = () => { if (disabled) return; setInner(!on); onChange && onChange(!on); };
  return (
    <label onClick={toggle} style={{ display: "inline-flex", gap: 10, alignItems: "center", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
      <span style={{ width: 38, height: 22, borderRadius: 999, background: on ? "var(--accent)" : "var(--paper-3)", position: "relative", transition: "background var(--dur-base) var(--ease-out)", boxShadow: "var(--shadow-inset)", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 18, height: 18, borderRadius: 999, background: "#fff", boxShadow: "var(--shadow-1)", transition: "left var(--dur-base) var(--ease-spring)" }} />
      </span>
      {label && <span style={{ font: "var(--type-body-sm)", color: "var(--text-primary)" }}>{label}</span>}
    </label>
  );
}