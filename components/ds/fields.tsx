"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./Icon";

function Field({ label, hint, error, children }: { label?: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      {label && <span style={{ font: "var(--type-label)", color: "var(--text-primary)" }}>{label}</span>}
      {children}
      {(error || hint) && <span style={{ font: "var(--type-caption)", color: error ? "var(--danger)" : "var(--text-tertiary)" }}>{error || hint}</span>}
    </label>
  );
}

const ctrl = (focus: boolean, error?: string): CSSProperties => ({
  width: "100%", boxSizing: "border-box", border: "1px solid " + (error ? "var(--danger)" : focus ? "var(--accent)" : "var(--border-strong)"), borderRadius: "var(--radius-md)",
  background: "var(--surface-card)", color: "var(--text-primary)", font: "var(--type-body)", outline: "none", boxShadow: focus ? "var(--shadow-focus)" : "var(--shadow-inset)",
  transition: "border-color var(--dur-fast), box-shadow var(--dur-fast)",
});

interface Common {
  label?: string;
  hint?: string;
  error?: string;
  name?: string;
  disabled?: boolean;
  style?: CSSProperties;
}

export function Input({ label, hint, error, icon, value, defaultValue, placeholder, onChange, type = "text", name, disabled, required, maxLength, style }: Common & {
  icon?: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (v: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
}) {
  const [f, setF] = useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
        {icon && <Icon name={icon} size={16} color="var(--text-tertiary)" style={{ position: "absolute", left: 14 }} />}
        <input type={type} name={name} value={value} defaultValue={defaultValue} placeholder={placeholder} disabled={disabled} required={required} maxLength={maxLength}
          aria-invalid={!!error} onChange={(e) => onChange?.(e.target.value)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          style={{ ...ctrl(f, error), height: 44, padding: icon ? "0 14px 0 38px" : "0 14px", opacity: disabled ? 0.5 : 1, ...style }} />
      </span>
    </Field>
  );
}

export function Select({ label, hint, error, options, value, defaultValue, onChange, name, disabled, style }: Common & {
  options: (string | { value: string; label: string })[];
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
}) {
  const [f, setF] = useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <select name={name} value={value} defaultValue={defaultValue} disabled={disabled} onChange={(e) => onChange?.(e.target.value)} onFocus={() => setF(true)} onBlur={() => setF(false)}
          style={{ ...ctrl(f, error), height: 44, padding: "0 40px 0 14px", appearance: "none", WebkitAppearance: "none", cursor: "pointer", ...style }}>
          {options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
        <Icon name="chevron-down" size={16} color="var(--text-tertiary)" style={{ position: "absolute", right: 14, pointerEvents: "none" }} />
      </span>
    </Field>
  );
}

export function Textarea({ label, hint, error, value, defaultValue, placeholder, onChange, rows = 4, maxLength, name, disabled, style }: Common & {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (v: string) => void;
  rows?: number;
  maxLength?: number;
}) {
  const [f, setF] = useState(false);
  const [len, setLen] = useState((value ?? defaultValue ?? "").length);
  return (
    <Field label={label} hint={maxLength ? (hint ? hint + " · " : "") + len + "/" + maxLength : hint} error={error}>
      <textarea name={name} rows={rows} value={value} defaultValue={defaultValue} placeholder={placeholder} maxLength={maxLength} disabled={disabled} aria-invalid={!!error}
        onChange={(e) => { setLen(e.target.value.length); onChange?.(e.target.value); }} onFocus={() => setF(true)} onBlur={() => setF(false)}
        style={{ ...ctrl(f, error), padding: "12px 14px", resize: "vertical", lineHeight: "var(--leading-base)", ...style }} />
    </Field>
  );
}
