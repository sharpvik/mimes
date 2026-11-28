import React from "react";
import { Card } from "../display/Card.jsx";
import { Badge } from "../display/Badge.jsx";
import { Button } from "../actions/Button.jsx";
import { Icon } from "../actions/Icon.jsx";
import { PersonaAvatar } from "./PersonaAvatar.jsx";
import { ConfidenceMeter } from "./ConfidenceMeter.jsx";
export function PersonaCard({ name, src, age, occupation, location, segmentType = "Consumer", quote, confidence, selected, onOpen, onInterview }) {
  return (
    <Card interactive selected={selected} onClick={onOpen} padding={0} style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ padding: "22px 22px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <PersonaAvatar name={name} src={src} size={72} />
          <Badge tone={segmentType.toLowerCase()}>{segmentType}</Badge>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ font: "var(--type-title)", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "var(--tracking-snug)" }}>{name}{age ? <span style={{ fontWeight: 500, color: "var(--text-tertiary)" }}>, {age}</span> : null}</span>
          <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>{occupation}</span>
          {location && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, font: "var(--type-caption)", color: "var(--text-tertiary)" }}><Icon name="map-pin" size={13} />{location}</span>}
        </div>
        {quote && <p style={{ margin: 0, font: "italic 400 14px/21px var(--font-sans)", color: "var(--text-secondary)", textWrap: "pretty" }}>“{quote}”</p>}
      </div>
      <div style={{ marginTop: "auto", padding: "12px 16px 12px 22px", borderTop: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "var(--paper-1)" }}>
        {confidence != null ? <ConfidenceMeter value={confidence} /> : <span />}
        <Button size="sm" variant="soft" icon="message-circle" onClick={e => { e.stopPropagation(); onInterview && onInterview(); }}>Interview</Button>
      </div>
    </Card>
  );
}