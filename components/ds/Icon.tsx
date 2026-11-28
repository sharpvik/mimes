import type { CSSProperties } from "react";

// Lucide icon font (app/lucide/lucide.css). `name` is any Lucide glyph name.
export function Icon({ name, size = 18, color, style }: { name: string; size?: number; color?: string; style?: CSSProperties }) {
  return (
    <i
      className={"icon-" + name}
      aria-hidden="true"
      style={{ fontSize: size, lineHeight: 1, width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", color: color || "currentColor", flexShrink: 0, ...style }}
    />
  );
}
