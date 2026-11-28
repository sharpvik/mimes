import { Icon } from "./Icon";
import { tintFor } from "./PersonaAvatar";

/** A project's square: its logo when it has one, otherwise its first letter on a tint. */
export function ProjectTile({ name, src, size = 28 }: { name: string; src?: string; size?: number }) {
  const t = tintFor(name);
  const letter = name.trim().slice(0, 1).toUpperCase();
  return (
    <span style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), overflow: "hidden", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: src ? "var(--surface-card)" : "var(--tint-" + t + ")", color: "var(--tint-" + t + "-ink)", font: "700 " + Math.round(size * 0.46) + "px/1 var(--font-sans)",
      boxShadow: "inset 0 0 0 1px oklch(0.3 0.03 60 / 0.08)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- served from our own bucket route, already 512px */}
      {src ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : letter || <Icon name="image" size={Math.round(size * 0.45)} />}
    </span>
  );
}
