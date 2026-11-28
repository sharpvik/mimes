import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { generatePortraitsAction } from "@/app/actions";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { Notice, PageSkeleton } from "@/components/app/PageHeader";
import { TypingDots } from "@/components/ds/chat";
import { Icon } from "@/components/ds/Icon";
import * as data from "@/lib/data";
import { personaView } from "@/lib/persona";
import { portraitsEnabled } from "@/lib/portraits";
import { PersonaGallery } from "./PersonaGallery";

export const metadata: Metadata = { title: "Personas" };

export default function PersonasPage({ params }: PageProps<"/projects/[projectId]/personas">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Personas params={params} />
    </Suspense>
  );
}

async function Personas({ params }: Pick<PageProps<"/projects/[projectId]/personas">, "params">) {
  await connection();
  const { projectId } = await params;
  const [p, personas] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId)]);
  if (!p) notFound();
  if (personas.length === 0) {
    const running = p.segments_status === "running";
    return (
      <div>
        {running && <AutoRefresh />}
        <h1 style={{ margin: "0 0 28px", font: "var(--type-h1)", letterSpacing: "var(--tracking-tight)" }}>Say hi to your customers</h1>
        {running ? (
          <Notice icon={<TypingDots />} title="Your personas are on their way">
            We&apos;re finding your segments and sketching a person for each one. This page updates by itself.
          </Notice>
        ) : (
          <Notice icon={<Icon name="users" size={24} color="var(--text-tertiary)" />} title="No personas yet"
            actions={<Link href={`/projects/${p.id}/segments`}>Find your segments first</Link>}>
            Every persona comes from a customer segment. Find your segments and they&apos;ll show up here.
          </Notice>
        )}
      </div>
    );
  }
  const painting = personas.some((x) => x.portrait_status === "running");
  return (
    <>
      {painting && <AutoRefresh />}
      <PersonaGallery projectId={p.id} personas={personas.map(personaView)} panel={p.panel_persona_ids}
        paint={portraitsEnabled() ? generatePortraitsAction.bind(null, p.id, undefined) : undefined} />
    </>
  );
}
