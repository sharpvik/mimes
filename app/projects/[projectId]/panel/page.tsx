import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice, PageHeader, PageSkeleton } from "@/components/app/PageHeader";
import { Icon } from "@/components/ds/Icon";
import * as data from "@/lib/data";
import { personaView } from "@/lib/persona";
import { Panel } from "./Panel";

export const metadata: Metadata = { title: "Panel" };

export default function PanelPage({ params }: PageProps<"/projects/[projectId]/panel">) {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<PageProps<"/projects/[projectId]/panel">, "params">) {
  await connection();
  const { projectId } = await params;
  const [p, personas, rounds] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId), data.listPanelRounds(projectId)]);
  if (!p) notFound();
  const views = new Map(personas.map((x) => [x.id, personaView(x)]));
  const members = p.panel_persona_ids.flatMap((id) => (views.has(id) ? [views.get(id)!] : []));
  if (members.length === 0 && rounds.length === 0) {
    return (
      <div>
        <PageHeader eyebrow="Panel" title="Ask everyone at once" sub="Same question, every persona. Handy for pricing checks and quick reactions to a concept." />
        <Notice icon={<Icon name="messages-square" size={24} color="var(--text-tertiary)" />} title="Your panel is empty"
          actions={<Link href={`/projects/${p.id}/personas`}>Pick personas</Link>}>
          Tick a few personas on the Personas page and they&apos;ll show up here.
        </Notice>
      </div>
    );
  }
  return (
    <Panel
      projectId={p.id}
      members={members}
      people={Object.fromEntries([...views].map(([id, v]) => [id, { name: v.name, occupation: v.occupation, portraitUrl: v.portraitUrl }]))}
      initial={rounds}
    />
  );
}
