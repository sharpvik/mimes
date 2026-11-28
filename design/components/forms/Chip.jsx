import React from "react";
import { Icon } from "../actions/Icon.jsx";
export function Chip({ children, icon, selected, onClick, onRemove, size = "md" }) {
  const [h, setH] = React.useState(false);
  return (
    <button type="button" onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, height: size === "sm" ? 28 : 34, padding: "0 " + (onRemove ? 8 : 14) + "px 0 " + (icon ? 10 : 14) + "px", borderRadius: 999,
        border: "1px solid " + (selected ? "var(--accent)" : "var(--border-subtle)"), background: selected ? "var(--accent-soft)" : h ? "var(--surface-hover)" : "var(--surface-card)",
        color: selected ? "var(--blue-700)" : "var(--text-secondary)", font: "500 " + (size === "sm" ? 12 : 13) + "px/1 var(--font-sans)", cursor: "pointer", transition: "all var(--dur-fast) var(--ease-out)", whiteSpace: "nowrap" }}>
      {icon && <Icon name={icon} size={15} />}
      {children}
      {onRemove && <span onClick={e => { e.stopPropagation(); onRemove(); }} style={{ display: "inline-flex", marginLeft: 2, opacity: 0.7 }}><Icon name="x" size={14} /></span>}
    </button>
  );
}