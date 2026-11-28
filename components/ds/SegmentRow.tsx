"use client";

import { useState } from "react";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { PersonaAvatar } from "./PersonaAvatar";
import { ScoreBar } from "./ScoreBar";

export const SEGMENT_GRID = "28px minmax(0,2.4fr) minmax(0,1fr) minmax(0,1fr) 72px 20px";

export function SegmentRow({ name, description, segmentType = "Consumer", personaName, personaSrc, estimatedSize, businessFit, accessibility, rank, onClick }: {
  name: string;
  description?: string;
  segmentType?: string;
  personaName?: string;
  personaSrc?: string;
  estimatedSize?: string;
  businessFit?: number;
  accessibility?: number;
  rank?: number;
  onClick?: () => void;
}) {
  const [h, setH] = useState(false);
  return (
    <div className="segment-row" role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined}
      onClick={onClick} onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "grid", gridTemplateColumns: SEGMENT_GRID, alignItems: "center", gap: 20, padding: "16px 20px", borderRadius: "var(--radius-md)", background: h ? "var(--surface-hover)" : "transparent", cursor: onClick ? "pointer" : undefined, transition: "background var(--dur-fast)" }}>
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
      <div className="segment-fit"><ScoreBar label="Fit" value={businessFit || 0} /></div>
      <div className="segment-reach"><ScoreBar label="Reach" value={accessibility || 0} tone="neutral" /></div>
      <span className="segment-size" style={{ font: "var(--type-meta)", color: "var(--text-secondary)", textAlign: "right" }}>{estimatedSize ?? "—"}</span>
      <span className="segment-go" style={{ display: "flex" }}><Icon name="chevron-right" size={16} color="var(--text-tertiary)" /></span>
    </div>
  );
}
