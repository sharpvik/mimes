import React from "react";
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
export function Textarea({ label, hint, error, value, defaultValue, placeholder, onChange, rows = 4, maxLength, style }) {
  const [f, setF] = React.useState(false);
  const [len, setLen] = React.useState((value || defaultValue || "").length);
  return (
    <Field label={label} hint={maxLength ? (hint ? hint + " · " : "") + len + "/" + maxLength : hint} error={error}>
      <textarea rows={rows} value={value} defaultValue={defaultValue} placeholder={placeholder} maxLength={maxLength}
        onChange={e => { setLen(e.target.value.length); onChange && onChange(e.target.value, e); }} onFocus={() => setF(true)} onBlur={() => setF(false)}
        style={{ ...ctrl(f, error), padding: "12px 14px", resize: "vertical", lineHeight: "var(--leading-base)", ...style }} />
    </Field>
  );
}