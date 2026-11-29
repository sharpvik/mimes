"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { answerPanelAction, askPanelAction } from "@/app/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { useToast } from "@/components/app/toast";
import { uploadImage } from "@/components/app/upload-image";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { ChatImages, Composer, ReplySources, TypingDots, type ChatImage, type ChatSource } from "@/components/ds/chat";
import { Chip } from "@/components/ds/Chip";
import { PersonaAvatar } from "@/components/ds/PersonaAvatar";
import type { PanelRound } from "@/lib/data";
import type { PersonaView } from "@/lib/persona";

type Person = { name: string; occupation?: string; portraitUrl?: string };

export function Panel({ projectId, members, people, initial }: {
  projectId: string;
  members: PersonaView[];
  people: Record<string, Person>;
  initial: PanelRound[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [rounds, setRounds] = useState(initial);
  const [busy, setBusy] = useState(false);
  // Answers being fetched by this tab. Anything else still missing was abandoned (a reload mid-round) and can be asked again.
  const [asking, setAsking] = useState<Set<string>>(() => new Set());
  const key = (roundId: string, personaId: string) => `${roundId}:${personaId}`;
  const mark = (k: string, on: boolean) => setAsking((s) => { const n = new Set(s); if (on) n.add(k); else n.delete(k); return n; });

  const setAnswer = (roundId: string, personaId: string, a: { content?: string; sources?: ChatSource[]; error?: string }) =>
    setRounds((rs) => rs.map((r) => (r.id === roundId ? { ...r, answers: { ...r.answers, [personaId]: { content: a.content ?? null, error: a.error ?? null, sources: a.sources ?? null } } } : r)));

  const answer = async (roundId: string, personaId: string) => {
    const k = key(roundId, personaId);
    mark(k, true);
    setAnswer(roundId, personaId, {});
    try {
      setAnswer(roundId, personaId, await answerPanelAction(projectId, roundId, personaId));
    } catch {
      setAnswer(roundId, personaId, { error: "Something went wrong." });
    } finally {
      mark(k, false);
    }
  };

  const ask = async (q: string, images: ChatImage[]) => {
    setBusy(true);
    const res = await askPanelAction(projectId, q, images.map((i) => i.id));
    if (!res.roundId) {
      setBusy(false);
      toast({ tone: "danger", title: "Couldn't ask the panel", message: res.error });
      return false;
    }
    // The server's list, not ours: membership may have changed in another tab.
    const ids = res.personaIds ?? [];
    setRounds((rs) => [...rs, { id: res.roundId!, question: q, images: res.images ?? images, persona_ids: ids, answers: {} }]);
    // Each answer shows up as soon as it arrives.
    await Promise.all(ids.map((id) => answer(res.roundId!, id)));
    setBusy(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "calc(100dvh - var(--shell-chrome))" }}>
      <PageHeader eyebrow="Panel" title="Ask everyone at once" sub="Same question, every persona. Handy for pricing checks and quick reactions to a concept."
        actions={<Button variant="secondary" icon="user-plus" onClick={() => router.push(`/projects/${projectId}/personas`)}>Edit panel</Button>} />
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {members.map((p) => (
          <Chip key={p.id} size="sm" onClick={() => router.push(`/projects/${projectId}/personas/${p.id}`)}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><PersonaAvatar name={p.name} src={p.portraitUrl} size={18} />{p.name}</span>
          </Chip>
        ))}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 28, marginBottom: 20 }}>
        {rounds.length === 0 && (
          <Card tone="sunken" padding={32} style={{ textAlign: "center", color: "var(--text-secondary)", font: "var(--type-body)" }}>Ask something below. Answers show up side by side.</Card>
        )}
        {rounds.map((r) => (
          <div key={r.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {r.images.length > 0 && <div style={{ alignSelf: "flex-end", maxWidth: 560 }}><ChatImages images={r.images} align="end" /></div>}
            {r.question && <div style={{ alignSelf: "flex-end", background: "var(--accent)", color: "var(--text-on-accent)", padding: "11px 16px", borderRadius: 20, borderBottomRightRadius: 6, font: "var(--type-body)", maxWidth: 560, whiteSpace: "pre-wrap" }}>{r.question}</div>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              {r.persona_ids.map((id) => {
                const who = people[id];
                if (!who) return null;
                const a = r.answers[id];
                return (
                  <Card key={id} padding={18} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <PersonaAvatar name={who.name} src={who.portraitUrl} size={32} />
                      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span style={{ font: "var(--type-label)" }}>{who.name}</span>
                        {who.occupation && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{who.occupation}</span>}
                      </div>
                    </div>
                    {a?.content ? (
                      <>
                        <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-primary)", textWrap: "pretty", whiteSpace: "pre-wrap", animation: "mimes-rise var(--dur-base) var(--ease-out)" }}>{a.content}</p>
                        {/* Pushed to the card's foot, so the lines sit level across a row of answers. */}
                        {a.sources?.length ? <div style={{ marginTop: "auto", paddingTop: 2 }}><ReplySources sources={a.sources} /></div> : null}
                      </>
                    ) : a?.error || !asking.has(key(r.id, id)) ? (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>
                        {a?.error ? <>{who.name.split(" ")[0]} couldn&apos;t answer: {a.error}</> : <>{who.name.split(" ")[0]} hasn&apos;t answered yet.</>}
                        <Button size="sm" variant="ghost" icon="refresh-cw" onClick={() => answer(r.id, id)}>Ask again</Button>
                      </div>
                    ) : (
                      <div style={{ padding: "6px 0" }}><TypingDots /></div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "sticky", bottom: 0, paddingBottom: 8, paddingTop: 8, background: "var(--bg-app)" }}>
        {members.length > 0 ? (
          <Composer placeholder="Ask the panel, or show them a design…" disabled={busy} onSend={ask} upload={(f) => uploadImage(projectId, f)}
            suggestions={rounds.length ? [] : ["What would you pay for this?", "What's your biggest headache with this today?", "How do you find new tools?"]} />
        ) : (
          <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-tertiary)", textAlign: "center" }}>Your panel is empty. Pick personas to ask something new.</p>
        )}
      </div>
    </div>
  );
}
