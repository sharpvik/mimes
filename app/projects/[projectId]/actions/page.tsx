import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice, PageHeader, PageSkeleton } from "@/components/app/PageHeader";
import { Icon } from "@/components/ds/Icon";
import * as data from "@/lib/data";
import { personaView } from "@/lib/persona";
import { ActionPointList } from "./ActionPointList";

export const metadata: Metadata = { title: "Action points" };

export default function ActionPointsPage({ params }: PageProps<"/projects/[projectId]/actions">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ActionPoints params={params} />
    </Suspense>
  );
}

async function ActionPoints({ params }: Pick<PageProps<"/projects/[projectId]/actions">, "params">) {
  await connection();
  const { projectId } = await params;
  const [p, points, personas] = await Promise.all([data.getProject(projectId), data.listActionPoints(projectId), data.listPersonas(projectId)]);
  if (!p) notFound();
  const base = `/projects/${p.id}`;
  const people = Object.fromEntries(personas.map((x) => {
    const v = personaView(x);
    return [x.id, { name: v.name, occupation: v.occupation, src: v.portraitUrl }];
  }));
  return (
    <div style={{ maxWidth: 860 }}>
      <PageHeader eyebrow="Action points" title="What to act on"
        sub="Collected from your interviews and panel as they happen. Only what should change what you build, charge or say makes the list, highest impact first." />
      {points.length === 0 ? (
        <Notice icon={<Icon name="list-checks" size={24} color="var(--text-tertiary)" />} title="Nothing to act on yet"
          actions={<Link href={`${base}/interviews`}>Start an interview</Link>}>
          Points show up here as your personas tell you things worth acting on, each with the words that back it.
        </Notice>
      ) : (
        <ActionPointList projectId={p.id} points={points} people={people} />
      )}
    </div>
  );
}
