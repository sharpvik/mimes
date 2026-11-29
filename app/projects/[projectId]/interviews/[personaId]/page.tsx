import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/app/PageHeader";
import * as data from "@/lib/data";
import { personaView } from "@/lib/persona";
import { Interview } from "./Interview";

export const metadata: Metadata = { title: "Interview" };

const SUGGESTIONS: Record<string, string> = {
  "Pain points": "What's the hardest part of your week?",
  Pricing: "What would you pay for something like this?",
  Concept: "What's your first reaction to this idea?",
  Messaging: "How would you describe this to a friend?",
  Features: "What's the one thing it has to do well?",
};

export default function InterviewPage({ params }: PageProps<"/projects/[projectId]/interviews/[personaId]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<PageProps<"/projects/[projectId]/interviews/[personaId]">, "params">) {
  await connection();
  const { projectId, personaId } = await params;
  const [p, row] = await Promise.all([data.getProject(projectId), data.getPersona(projectId, personaId)]);
  if (!p || !row) notFound();
  const messages = await data.listMessages(row.id);
  const focus = p.test_focus.length ? p.test_focus : ["Pain points", "Pricing", "Features"];
  return (
    <Interview
      projectId={p.id}
      persona={personaView(row)}
      initial={messages.map((m) => ({ id: m.id, role: m.role, content: m.content, images: m.attachments.map(data.imageView), sources: m.sources ?? [] }))}
      suggestions={focus.map((f) => SUGGESTIONS[f]).filter(Boolean).slice(0, 3)}
    />
  );
}
