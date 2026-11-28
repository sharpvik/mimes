import React from "react";
export function Icon({ name, size = 18, color, style, ...rest }) {
  return <i className={"icon-" + name} aria-hidden="true" style={{ fontSize: size, lineHeight: 1, width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", color: color || "currentColor", flexShrink: 0, ...style }} {...rest} />;
}