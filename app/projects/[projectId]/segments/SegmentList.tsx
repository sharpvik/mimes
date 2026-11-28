"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { Dialog } from "@/components/ds/Dialog";
import { type Level, segmentGrid, SegmentRow } from "@/components/ds/SegmentRow";
import { Tabs } from "@/components/ds/Tabs";

interface Row {
  personaId: string;
  rank: number;
  name: string;
  description?: string;
  segmentType: string;
  personaName: string;
  personaSrc?: string;
  pain?: Level;
  urgency?: Level;
  size: string;
}

const TYPES = ["All", "Business", "Consumer", "Supplier"];

export function SegmentList({ projectId, rows }: { projectId: string; rows: Row[] }) {
  const router = useRouter();
  const [tab, setTab] = useState("All");
  const shown = rows.filter((r) => tab === "All" || r.segmentType === tab);
  const count = (t: string) => rows.filter((r) => t === "All" || r.segmentType === t).length;
  // Without any level the pain and urgency columns would only hold dashes.
  const leveled = rows.some((r) => r.pain || r.urgency);
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
        <Tabs items={TYPES.filter((t) => count(t) > 0).map((t) => ({ value: t, label: t, count: count(t) }))} value={tab} onChange={setTab} />
        <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Sorted by priority</span>
      </div>
      <Card padding={8}>
        <div className="segment-header" style={{ display: "grid", gridTemplateColumns: segmentGrid(leveled), gap: 20, padding: "8px 20px 10px", font: "600 12px/16px var(--font-sans)", color: "var(--text-tertiary)", borderBottom: "1px solid var(--border-subtle)", marginBottom: 4 }}>
          <span>#</span><span>Segment</span>{leveled && <><span>Pain</span><span>Urgency</span></>}<span style={{ textAlign: "right" }}>Size</span><span />
        </div>
        {shown.map((r) => (
          <SegmentRow key={r.personaId} rank={r.rank} name={r.name} description={r.description} segmentType={r.segmentType} personaName={r.personaName} personaSrc={r.personaSrc}
            pain={r.pain} urgency={r.urgency} leveled={leveled} estimatedSize={r.size}
            onClick={() => router.push(`/projects/${projectId}/personas/${r.personaId}`)} />
        ))}
      </Card>
    </>
  );
}

/** Regenerating replaces every persona and its interviews, so it asks first. */
export function RegenerateButton({ action }: { action: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="secondary" icon="refresh-cw" onClick={() => setOpen(true)}>Regenerate</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Find new segments?"
        description="We'll start over from your idea. Your current personas, their interviews and panel answers will be replaced."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Keep these</Button>
            <Button variant="danger" icon="refresh-cw" disabled={pending} onClick={() => start(() => action())}>
              {pending ? "Starting…" : "Start over"}
            </Button>
          </>
        } />
    </>
  );
}
