"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setPanelMemberAction } from "@/app/actions";
import { ActionButton } from "@/components/app/ActionButton";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ds/Button";
import { Checkbox } from "@/components/ds/Checkbox";
import { Input } from "@/components/ds/fields";
import { PersonaCard } from "@/components/ds/PersonaCard";
import type { PersonaView } from "@/lib/persona";

export function PersonaGallery({ projectId, personas, panel, paint }: {
  projectId: string;
  personas: PersonaView[];
  panel: string[];
  /** Paints the missing portraits; absent when there is no OpenAI key. */
  paint?: () => Promise<void>;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [, start] = useTransition();
  const [selected, setSelected] = useOptimistic(panel, (cur, { id, on }: { id: string; on: boolean }) =>
    on ? [...cur.filter((x) => x !== id), id] : cur.filter((x) => x !== id),
  );
  const inPanel = selected.filter((id) => personas.some((p) => p.id === id));
  const toggle = (id: string, on: boolean) =>
    start(async () => {
      setSelected({ id, on });
      await setPanelMemberAction(projectId, id, on);
    });
  const needle = q.trim().toLowerCase();
  const shown = needle
    ? personas.filter((p) => [p.name, p.occupation, p.location, p.segmentName].some((s) => s?.toLowerCase().includes(needle)))
    : personas;
  const base = `/projects/${projectId}`;
  return (
    <div>
      <PageHeader
        eyebrow="Personas"
        title="Say hi to your customers"
        sub={`${personas.length === 1 ? "One person" : personas.length + " people"}, one per segment. Open a profile to see what drives them, or jump straight into a conversation.`}
        actions={<>
          {paint && <PaintButton personas={personas} paint={paint} />}
          <Button icon="messages-square" variant={inPanel.length ? "primary" : "secondary"} disabled={!inPanel.length} onClick={() => router.push(base + "/panel")}>
            Ask the panel{inPanel.length ? ` (${inPanel.length})` : ""}
          </Button>
        </>}
      />
      <div style={{ display: "flex", gap: 12, marginBottom: 18, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ width: 320, maxWidth: "100%" }}>
          <Input icon="search" placeholder="Search by name, role or city" value={q} onChange={setQ} />
        </div>
        <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Tick personas to add them to a panel</span>
      </div>
      {shown.length === 0 ? (
        <p style={{ font: "var(--type-body)", color: "var(--text-secondary)" }}>Nobody matches &ldquo;{q}&rdquo;.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 18 }}>
          {shown.map((p) => {
            const on = selected.includes(p.id);
            return (
              <PersonaCard key={p.id} name={p.name} src={p.portraitUrl} age={p.age} occupation={p.occupation} location={p.location} segmentType={p.segmentType}
                description={p.description} confidence={p.confidence} selected={on}
                onOpen={() => router.push(`${base}/personas/${p.id}`)} onInterview={() => router.push(`${base}/interviews/${p.id}`)}
                corner={
                  <span onClick={(e) => e.stopPropagation()}>
                    <Checkbox checked={on} ariaLabel={`Add ${p.name} to the panel`} onChange={(v) => toggle(p.id, v)} />
                  </span>
                } />
            );
          })}
        </div>
      )}
    </div>
  );
}

function PaintButton({ personas, paint }: { personas: PersonaView[]; paint: () => Promise<void> }) {
  const painting = personas.filter((p) => p.portraitStatus === "running").length;
  const missing = personas.filter((p) => !p.portraitUrl && p.portraitStatus !== "running").length;
  if (painting) return <Button icon="image" variant="secondary" disabled>Painting {painting} portrait{painting === 1 ? "" : "s"}…</Button>;
  if (!missing) return null;
  return <ActionButton action={paint} icon="image" variant="secondary" pendingLabel="Starting…">Paint {missing === personas.length ? "portraits" : `${missing} missing portrait${missing === 1 ? "" : "s"}`}</ActionButton>;
}
