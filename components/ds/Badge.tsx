import type { ReactNode } from "react";
import { Icon } from "./Icon";

const TONES = {
  neutral: ["var(--paper-2)", "var(--text-secondary)"], accent: ["var(--accent-soft)", "var(--blue-700)"],
  success: ["var(--success-soft)", "oklch(0.42 0.1 152)"], warning: ["var(--warning-soft)", "oklch(0.48 0.1 70)"], danger: ["var(--danger-soft)", "oklch(0.48 0.15 28)"],
  consumer: ["var(--segment-consumer)", "var(--segment-consumer-ink)"], business: ["var(--segment-business)", "var(--segment-business-ink)"], supplier: ["var(--segment-supplier)", "var(--segment-supplier-ink)"],
  peach: ["var(--tint-peach)", "var(--tint-peach-ink)"], butter: ["var(--tint-butter)", "var(--tint-butter-ink)"], sage: ["var(--tint-sage)", "var(--tint-sage-ink)"], sky: ["var(--tint-sky)", "var(--tint-sky-ink)"], lilac: ["var(--tint-lilac)", "var(--tint-lilac-ink)"], rose: ["var(--tint-rose)", "var(--tint-rose-ink)"],
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({ children, tone = "neutral", icon, dot }: { children?: ReactNode; tone?: BadgeTone | string; icon?: string; dot?: boolean }) {
  const [bg, fg] = TONES[tone as BadgeTone] || TONES.neutral;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 22, padding: "0 9px", borderRadius: 999, background: bg, color: fg, font: "600 12px/1 var(--font-sans)", whiteSpace: "nowrap" }}>
      {dot && <span style={{ width: 6, height: 6, borderRadius: 999, background: "currentColor" }} />}
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}
