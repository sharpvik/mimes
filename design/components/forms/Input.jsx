import React from "react";
import { Icon } from "../actions/Icon.jsx";
function Field({ label, hint, error, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      {label && <span style={{ font: "var(--type-label)", color: "var(--text-primary)" }}>{label}</span>}
      {children}
      {(error || hint) && <span style={{ font: "var(--type-caption)", color: error ? "var(--danger)" : "var(--text-tertiary)" }}>{error || hint}</span>}
    </label>
  );
}
const ctrl = (focus, error) => ({ width: "100%", boxSizing: "border-box", border: "1px solid " + (error ? "var(--danger)" : focus ? "var(--accent)" : "var(--border-strong)"), borderRadius: "var(--radius-md)", background: "var(--surface-card)", color: "var(--text-primary)", font: "var(--type-body)", outline: "none", boxShadow: focus ? "var(--shadow-focus)" : "var(--shadow-inset)", transition: "border-color var(--dur-fast), box-shadow var(--dur-fast)" });
export function Input({ label, hint, error, icon, value, defaultValue, placeholder, onChange, type = "text", disabled, style }) {
  const [f, setF] = React.useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
        {icon && <Icon name={icon} size={16} color="var(--text-tertiary)" style={{ position: "absolute", left: 14 }} />}
        <input type={type} value={value} defaultValue={defaultValue} placeholder={placeholder} disabled={disabled}
          onChange={e => onChange && onChange(e.target.value, e)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          style={{ ...ctrl(f, error), height: 44, padding: icon ? "0 14px 0 38px" : "0 14px", opacity: disabled ? 0.5 : 1, ...style }} />
      </span>
    </Field>
  );
}