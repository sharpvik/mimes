"use client";

import { useState } from "react";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { PersonaAvatar } from "./PersonaAvatar";

/** A 1–4 level with its word; `detail` shows on hover. */
export interface Level {
  label: string;
  value: number;
  detail?: string;
}

/** Columns for a row, with or without the pain and urgency levels. */
export const segmentGrid = (leveled = true) =>
  leveled ? "28px minmax(0,2.4fr) minmax(0,1fr) minmax(0,1fr) 72px 20px" : "28px minmax(0,1fr) 72px 20px";

export function SegmentRow({ name, description, segmentType = "Consumer", personaName, personaSrc, estimatedSize, pain, urgency, leveled = true, rank, onClick }: {
  name: string;
  description?: string;
  segmentType?: string;
  personaName?: string;
  personaSrc?: string;
  estimatedSize?: string;
  pain?: Level;
  urgency?: Level;
  /** Whether to show the pain and urgency columns; a missing level in them shows as a dash. */
  leveled?: boolean;
  rank?: number;
  onClick?: () => void;
}) {
  const [h, setH] = useState(false);
  return (
    <div className="segment-row" role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      onClick={onClick} onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "grid", gridTemplateColumns: segmentGrid(leveled), alignItems: "center", gap: 20, padding: "16px 20px", borderRadius: "var(--radius-md)", background: h ? "var(--surface-hover)" : "transparent", cursor: onClick ? "pointer" : undefined, transition: "background var(--dur-fast)" }}>
      <span style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>{rank != null ? String(rank).padStart(2, "0") : ""}</span>
      <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
        <PersonaAvatar name={personaName || name} src={personaSrc} size={40} />
        <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
            <span style={{ font: "var(--type-label)", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            <Badge tone={segmentType.toLowerCase()}>{segmentType}</Badge>
          </div>
          {description && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{description}</span>}
        </div>
      </div>
      {leveled && <div className="segment-extra"><LevelMeter level={pain} /></div>}
      {leveled && <div className="segment-extra"><LevelMeter level={urgency} tone="neutral" /></div>}
      <span className="segment-extra" style={{ font: "var(--type-meta)", color: "var(--text-secondary)", textAlign: "right" }}>{estimatedSize ?? "—"}</span>
      <Icon name="chevron-right" size={16} color="var(--text-tertiary)" />
    </div>
  );
}

/** Four bars and the level's word; hovering shows the engine's full sentence. */
function LevelMeter({ level, tone = "accent" }: { level?: Level; tone?: "accent" | "neutral" }) {
  if (!level) return <span style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>—</span>;
  const col = tone === "accent" ? "var(--accent)" : "var(--ink-3)";
  return (
    <span title={level.detail} style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0, maxWidth: "100%" }}>
      <span style={{ display: "inline-flex", gap: 2, flexShrink: 0 }}>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} style={{ width: 6, height: 14, borderRadius: 2, background: level.value >= i ? col : "var(--paper-3)" }} />
        ))}
      </span>
      <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{level.label}</span>
    </span>
  );
}
