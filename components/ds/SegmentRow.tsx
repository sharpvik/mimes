"use client";

import { useState } from "react";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { PersonaAvatar } from "./PersonaAvatar";

/** A 1–4 level with its word; `detail` shows on hover. */
export interface Level {
  label: string;
  value: 1 | 2 | 3 | 4;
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
    <div className={leveled ? "segment-row" : "segment-row segment-row-bare"} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      onClick={onClick} onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "grid", gridTemplateColumns: segmentGrid(leveled), alignItems: "center", gap: 20, padding: "16px 20px", borderRadius: "var(--radius-md)", background: h ? "var(--surface-hover)" : "transparent", cursor: onClick ? "pointer" : undefined, transition: "background var(--dur-fast)" }}>
      <span className="segment-rank" style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>{rank != null ? String(rank).padStart(2, "0") : ""}</span>
      <div className="segment-who" style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
        <PersonaAvatar name={personaName || name} src={personaSrc} size={40} />
        <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <div className="segment-title" style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
            <span className="segment-name" style={{ font: "var(--type-label)", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            <Badge tone={segmentType.toLowerCase()}>{segmentType}</Badge>
          </div>
          {description && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{description}</span>}
        </div>
      </div>
      {leveled && <div className="segment-pain"><LevelMeter caption="Pain" level={pain} /></div>}
      {leveled && <div className="segment-urgency"><LevelMeter caption="Urgency" level={urgency} tone="neutral" /></div>}
      <span className="segment-size" style={{ font: "var(--type-meta)", color: "var(--text-secondary)", textAlign: "right" }}>{estimatedSize ?? "—"}</span>
      <span className="segment-go" style={{ display: "flex" }}><Icon name="chevron-right" size={16} color="var(--text-tertiary)" /></span>
    </div>
  );
}

/** Four bars and the level's word; hovering shows the engine's full sentence. The caption shows only on phones, which have no header. */
function LevelMeter({ caption, level, tone = "accent" }: { caption: string; level?: Level; tone?: "accent" | "neutral" }) {
  const col = tone === "accent" ? "var(--accent)" : "var(--ink-3)";
  return (
    <span title={level?.detail} style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <span className="segment-caption" style={{ display: "none", font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{caption}</span>
      {level ? (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ display: "inline-flex", gap: 2, flexShrink: 0 }}>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} style={{ width: 6, height: 14, borderRadius: 2, background: level.value >= i ? col : "var(--paper-3)" }} />
            ))}
          </span>
          <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{level.label}</span>
        </span>
      ) : (
        <span style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>—</span>
      )}
    </span>
  );
}
