"use client";

import type { ReactNode } from "react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";
import { ConfidenceMeter } from "./ConfidenceMeter";
import { Icon } from "./Icon";
import { PersonaAvatar } from "./PersonaAvatar";

export function PersonaCard({ name, src, age, occupation, location, segmentType = "Consumer", quote, description, confidence, selected, onOpen, onInterview, corner }: {
  name: string;
  src?: string;
  age?: number;
  occupation?: string;
  location?: string;
  segmentType?: string;
  /** One-line first-person quote */
  quote?: string;
  /** Plain one-line rationale, shown when there is no quote */
  description?: string;
  /** 0–1 confidence_score; omitted for personas without a full profile */
  confidence?: number;
  selected?: boolean;
  onOpen?: () => void;
  onInterview?: () => void;
  /** Rendered under the segment badge, e.g. a panel checkbox */
  corner?: ReactNode;
}) {
  return (
    <Card interactive selected={selected} onClick={onOpen} padding={0} style={{ display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
      <div style={{ padding: "22px 22px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <PersonaAvatar name={name} src={src} size={72} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 14 }}>
            <Badge tone={segmentType.toLowerCase()}>{segmentType}</Badge>
            {corner}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ font: "var(--type-title)", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "var(--tracking-snug)" }}>
            {name}
            {age ? <span style={{ fontWeight: 500, color: "var(--text-tertiary)" }}>, {age}</span> : null}
          </span>
          {occupation && <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>{occupation}</span>}
          {location && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, font: "var(--type-caption)", color: "var(--text-tertiary)" }}>
              <Icon name="map-pin" size={13} />
              {location}
            </span>
          )}
        </div>
        {quote ? (
          <p style={{ margin: 0, font: "italic 400 14px/21px var(--font-sans)", color: "var(--text-secondary)", textWrap: "pretty" }}>“{quote}”</p>
        ) : description ? (
          <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{description}</p>
        ) : null}
      </div>
      <div style={{ marginTop: "auto", padding: "12px 16px 12px 22px", borderTop: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "var(--paper-1)" }}>
        {confidence != null ? <ConfidenceMeter value={confidence} /> : <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Sketch</span>}
        <Button size="sm" variant="soft" icon="message-circle" onClick={(e) => { e.stopPropagation(); onInterview?.(); }}>Interview</Button>
      </div>
    </Card>
  );
}
