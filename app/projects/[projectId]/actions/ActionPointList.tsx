"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setActionPointStatusAction } from "@/app/actions";
import { Badge } from "@/components/ds/Badge";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { PersonaAvatar } from "@/components/ds/PersonaAvatar";
import { Tabs } from "@/components/ds/Tabs";
import type { ActionPointRow, ActionPointStatus } from "@/lib/data";

type Person = { name: string; occupation?: string; src?: string };

const IMPACT = { 3: { label: "High impact", tone: "danger" }, 2: { label: "Medium impact", tone: "warning" }, 1: { label: "Worth noting", tone: "neutral" } } as const;

const CATEGORY: Record<string, string> = {
  pain: "Pain", pricing: "Pricing", feature: "Feature", audience: "Audience", messaging: "Messaging", risk: "Risk",
};

const QUOTES_SHOWN = 2;

export function ActionPointList({ projectId, points, people }: { projectId: string; points: ActionPointRow[]; people: Record<string, Person> }) {
  const [tab, setTab] = useState<ActionPointStatus>("open");
  const [, start] = useTransition();
  const [shown, move] = useOptimistic(points, (cur, { id, status }: { id: string; status: ActionPointStatus }) =>
    cur.map((p) => (p.id === id ? { ...p, status } : p)),
  );
  const setStatus = (id: string, status: ActionPointStatus) =>
    start(async () => {
      move({ id, status });
      await setActionPointStatusAction(projectId, id, status);
    });
  const count = (s: ActionPointStatus) => shown.filter((p) => p.status === s).length;
  const list = shown.filter((p) => p.status === tab);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Tabs value={tab} onChange={(v) => setTab(v as ActionPointStatus)}
        items={[{ value: "open", label: "To do", count: count("open") }, { value: "done", label: "Done", count: count("done") }, { value: "dismissed", label: "Dismissed", count: count("dismissed") }]} />
      {list.length === 0 ? (
        <p style={{ margin: 0, font: "var(--type-body)", color: "var(--text-secondary)" }}>
          {tab === "open" ? "All caught up. New points arrive as you keep talking to people." : tab === "done" ? "Nothing marked done yet." : "Nothing dismissed."}
        </p>
      ) : (
        list.map((p) => <Point key={p.id} projectId={projectId} point={p} people={people} onStatus={(s) => setStatus(p.id, s)} />)
      )}
    </div>
  );
}

function Point({ projectId, point: p, people, onStatus }: { projectId: string; point: ActionPointRow; people: Record<string, Person>; onStatus: (s: ActionPointStatus) => void }) {
  const [all, setAll] = useState(false);
  const impact = IMPACT[p.impact];
  const quotes = all ? p.evidence : p.evidence.slice(-QUOTES_SHOWN);
  const voices = new Set(p.evidence.map((e) => e.persona_name)).size;
  return (
    <Card padding={22} style={{ display: "flex", flexDirection: "column", gap: 14, opacity: p.status === "open" ? 1 : 0.75 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Badge tone={impact.tone} dot>{impact.label}</Badge>
            <Badge>{CATEGORY[p.category] ?? p.category}</Badge>
            {voices > 1 && <Badge tone="accent">{voices} people</Badge>}
          </div>
          <h3 style={{ margin: 0, font: "var(--type-title)", color: "var(--text-primary)", textDecoration: p.status === "done" ? "line-through" : undefined }}>{p.title}</h3>
          <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{p.detail}</p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {p.status === "open" ? (
            <>
              <Button size="sm" variant="ghost" icon="x" onClick={() => onStatus("dismissed")}>Dismiss</Button>
              <Button size="sm" variant="secondary" icon="check" onClick={() => onStatus("done")}>Done</Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" icon="undo-2" onClick={() => onStatus("open")}>Reopen</Button>
          )}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
        {quotes.map((e, i) => {
          // A persona replaced by regenerated segments keeps its name; its interview is gone.
          const who = e.persona_id ? people[e.persona_id] : undefined;
          const href = !who ? undefined : e.panel_round_id ? `/projects/${projectId}/panel` : `/projects/${projectId}/interviews/${e.persona_id}`;
          return (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <PersonaAvatar name={who?.name ?? e.persona_name} src={who?.src} size={28} />
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ font: "400 14px/20px var(--font-sans)", color: "var(--text-primary)", textWrap: "pretty" }}>&ldquo;{e.quote}&rdquo;</span>
                <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>
                  {who?.name ?? e.persona_name}{who?.occupation ? `, ${who.occupation}` : ""}
                  {href ? <> · <Link href={href}>{e.panel_round_id ? "panel" : "interview"}</Link></> : " · from personas you had before regenerating segments"}
                </span>
              </div>
            </div>
          );
        })}
        {p.evidence.length > QUOTES_SHOWN && (
          <button type="button" onClick={() => setAll((a) => !a)}
            style={{ alignSelf: "flex-start", padding: 0, border: 0, background: "none", cursor: "pointer", font: "600 13px/18px var(--font-sans)", color: "var(--text-link)" }}>
            {all ? "Show fewer" : `Show all ${p.evidence.length} quotes`}
          </button>
        )}
      </div>
    </Card>
  );
}
