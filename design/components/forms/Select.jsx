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
export function Select({ label, hint, error, options = [], value, defaultValue, onChange, style }) {
  const [f, setF] = React.useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <select value={value} defaultValue={defaultValue} onChange={e => onChange && onChange(e.target.value, e)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          style={{ ...ctrl(f, error), height: 44, padding: "0 40px 0 14px", appearance: "none", WebkitAppearance: "none", cursor: "pointer", ...style }}>
          {options.map(o => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Icon name="chevron-down" size={16} color="var(--text-tertiary)" style={{ position: "absolute", right: 14, pointerEvents: "none" }} />
      </span>
    </Field>
  );
}