"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sendInterviewMessageAction, startInterviewAction, type ChatResult } from "@/app/actions";
import { useToast } from "@/components/app/toast";
import { uploadImage } from "@/components/app/upload-image";
import { Button } from "@/components/ds/Button";
import { ChatMessage, Composer, TypingIndicator, type ChatImage, type ChatSource } from "@/components/ds/chat";
import { Icon } from "@/components/ds/Icon";
import { PersonaAvatar } from "@/components/ds/PersonaAvatar";
import type { PersonaView } from "@/lib/persona";

interface Msg {
  id: string;
  role: "user" | "persona";
  content: string;
  images: ChatImage[];
  sources: ChatSource[];
  pending?: boolean;
}

export function Interview({ projectId, persona: p, initial, suggestions }: {
  projectId: string;
  persona: PersonaView;
  initial: Msg[];
  suggestions: string[];
}) {
  const toast = useToast();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [typing, setTyping] = useState(initial.length === 0);
  const [failedStart, setFailedStart] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const apply = (res: ChatResult, pendingId?: string) => {
    setTyping(false);
    if (res.error) {
      toast({ tone: "danger", title: `${p.firstName} couldn't answer`, message: res.error });
      return false;
    }
    setMsgs((m) => [...m.filter((x) => x.id !== pendingId), ...(res.messages ?? [])]);
    return true;
  };

  const start = async () => {
    setFailedStart(false);
    setTyping(true);
    if (!apply(await startInterviewAction(projectId, p.id))) setFailedStart(true);
  };

  // A brand-new interview opens with the persona saying hello, once.
  useEffect(() => {
    if (initial.length || started.current) return;
    started.current = true;
    startInterviewAction(projectId, p.id).then((res) => {
      if (!apply(res)) setFailedStart(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per mount
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  const send = async (text: string, images: ChatImage[]) => {
    const pendingId = "pending-" + Date.now();
    setMsgs((m) => [...m, { id: pendingId, role: "user", content: text, images, sources: [], pending: true }]);
    setTyping(true);
    const res = await sendInterviewMessageAction(projectId, p.id, text, images.map((i) => i.id));
    if (apply(res, pendingId)) return true;
    setMsgs((m) => m.filter((x) => x.id !== pendingId));
    return false;
  };

  return (
    <div style={{ height: "calc(100dvh - var(--shell-chrome))", display: "flex", flexDirection: "column", maxWidth: 820, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 18, borderBottom: "1px solid var(--border-subtle)" }}>
        <PersonaAvatar name={p.name} src={p.portraitUrl} size={48} status={typing ? "typing" : "online"} />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ font: "var(--type-title)", fontWeight: 700 }}>{p.name}</span>
          <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{[p.occupation, p.location].filter(Boolean).join(" · ")}</span>
        </div>
        <Link href={`/projects/${projectId}/personas/${p.id}`} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 32, padding: "0 14px", borderRadius: 999, font: "600 13px/1 var(--font-sans)", color: "var(--text-secondary)", textDecoration: "none" }}>
          <Icon name="user-round" size={16} />
          Profile
        </Link>
      </div>
      <div ref={scroller} style={{ flex: 1, overflowY: "auto", padding: "24px 4px", display: "flex", flexDirection: "column", gap: 14 }}>
        {msgs.map((m, i) => (
          <ChatMessage key={m.id} role={m.role} name={p.name} src={p.portraitUrl} showAvatar={m.role === "persona" && (i === 0 || msgs[i - 1].role !== "persona")} images={m.images} sources={m.sources}>
            {m.content}
          </ChatMessage>
        ))}
        {typing && <TypingIndicator name={p.name} src={p.portraitUrl} />}
        {failedStart && msgs.length === 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: 24, font: "var(--type-body)", color: "var(--text-secondary)" }}>
            {p.firstName} didn&apos;t pick up.
            <Button variant="secondary" icon="refresh-cw" onClick={start}>Try again</Button>
          </div>
        )}
      </div>
      <Composer placeholder={`Ask ${p.firstName} anything, or show them a design…`} disabled={typing} onSend={send} upload={(f) => uploadImage(projectId, f)}
        suggestions={msgs.filter((m) => m.role === "user").length === 0 ? suggestions : []} />
    </div>
  );
}
