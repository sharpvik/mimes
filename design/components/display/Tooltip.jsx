import React from "react";
export function Tooltip({ content, children, side = "top" }) {
  const [o, setO] = React.useState(false);
  const pos = side === "bottom" ? { top: "calc(100% + 8px)" } : { bottom: "calc(100% + 8px)" };
  return (
    <span onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)} style={{ position: "relative", display: "inline-flex" }}>
      {children}
      {o && <span role="tooltip" style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", ...pos, background: "var(--surface-inverse)", color: "var(--paper-1)", font: "500 12px/16px var(--font-sans)", padding: "6px 10px", borderRadius: 10, whiteSpace: "nowrap", boxShadow: "var(--shadow-2)", zIndex: 50, pointerEvents: "none", animation: "mimes-pop var(--dur-fast) var(--ease-out)" }}>{content}</span>}
    </span>
  );
}