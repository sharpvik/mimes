import React from "react";
import { Badge } from "../display/Badge.jsx";
import { Icon } from "../actions/Icon.jsx";
import { PersonaAvatar } from "./PersonaAvatar.jsx";
function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n); }
function LevelMeter({ level, tone = "accent" }) {
  if (!level) return <span style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>—</span>;
  const col = tone === "accent" ? "var(--accent)" : "var(--ink-3)";
  return (
    <span title={level.detail} style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
      <span style={{ display: "inline-flex", gap: 2, flexShrink: 0 }}>
        {[1, 2, 3, 4].map((i) => <span key={i} style={{ width: 6, height: 14, borderRadius: 2, background: level.value >= i ? col : "var(--paper-3)" }} />)}
      </span>
      <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{level.label}</span>
    </span>
  );
}
export function SegmentRow({ name, description, segmentType = "Consumer", personaName, estimatedSize, pain, urgency, rank, onClick }) {
  const [h, setH] = React.useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ display: "grid", gridTemplateColumns: "28px minmax(0,2.4fr) minmax(0,1fr) minmax(0,1fr) 72px 20px", alignItems: "center", gap: 20, padding: "16px 20px", borderRadius: "var(--radius-md)", background: h ? "var(--surface-hover)" : "transparent", cursor: onClick ? "pointer" : undefined, transition: "background var(--dur-fast)" }}>
      <span style={{ font: "var(--type-meta)", color: "var(--text-tertiary)" }}>{rank != null ? String(rank).padStart(2, "0") : ""}</span>
      <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
        <PersonaAvatar name={personaName || name} size={40} />
        <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
            <span style={{ font: "var(--type-label)", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            <Badge tone={segmentType.toLowerCase()}>{segmentType}</Badge>
          </div>
          {description && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{description}</span>}
        </div>
      </div>
      <LevelMeter level={pain} />
      <LevelMeter level={urgency} tone="neutral" />
      <span style={{ font: "var(--type-meta)", color: "var(--text-secondary)", textAlign: "right" }}>{estimatedSize != null ? fmt(estimatedSize) : "—"}</span>
      <Icon name="chevron-right" size={16} color="var(--text-tertiary)" />
    </div>
  );
}
