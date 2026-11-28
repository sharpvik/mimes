import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { findSegmentsAction } from "@/app/actions";
import { ActionButton } from "@/components/app/ActionButton";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { Notice, PageHeader, PageSkeleton } from "@/components/app/PageHeader";
import { TypingDots } from "@/components/ds/chat";
import { Icon } from "@/components/ds/Icon";
import * as data from "@/lib/data";
import { formatSize, painLevel, personaView, urgencyLevel } from "@/lib/persona";
import { RegenerateButton, SegmentList } from "./SegmentList";

export const metadata: Metadata = { title: "Segments" };

export default function SegmentsPage({ params }: PageProps<"/projects/[projectId]/segments">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Segments params={params} />
    </Suspense>
  );
}

async function Segments({ params }: Pick<PageProps<"/projects/[projectId]/segments">, "params">) {
  await connection();
  const { projectId } = await params;
  const [p, personas] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId)]);
  if (!p) notFound();
  const find = findSegmentsAction.bind(null, p.id);
  const running = p.segments_status === "running";
  const rows = personas.map((x) => ({
    personaId: x.id,
    rank: x.rank,
    name: x.segment_name,
    description: x.segment.description,
    segmentType: x.segment_type,
    personaName: personaView(x).name,
    personaSrc: personaView(x).portraitUrl,
    pain: painLevel(x.segment.key_characteristics?.problem_intensity),
    urgency: urgencyLevel(x.segment.key_characteristics?.time_horizon),
    size: formatSize(x.segment.estimated_size),
  }));
  return (
    <div>
      {running && <AutoRefresh />}
      <PageHeader
        eyebrow="Segments"
        title="Who you should talk to"
        sub={`Ranked by how promising each group looks for ${p.name}. Each one comes with a persona you can interview.`}
        actions={rows.length > 0 && !running && (
          <>
            <RegenerateButton action={find} />
            <Link href={`/projects/${p.id}/personas`} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 18px", borderRadius: 999, background: "var(--accent)", color: "var(--text-on-accent)", font: "600 14px/1 var(--font-sans)", textDecoration: "none" }}>
              <Icon name="users" size={18} />
              Meet personas
            </Link>
          </>
        )}
      />
      {running ? (
        <Notice icon={<TypingDots />} title="Finding your segments…">
          We&apos;re reading {p.name} and sketching a persona for each group. This usually takes a minute or two, and this page updates by itself.
        </Notice>
      ) : p.segments_status === "failed" ? (
        <Notice tone="danger" icon={<Icon name="circle-alert" size={24} color="var(--danger)" />} title="We couldn't find your segments"
          actions={<ActionButton action={find} icon="refresh-cw" pendingLabel="Starting…">Try again</ActionButton>}>
          {p.segments_error}
          {rows.length > 0 && " Your previous segments are below."}
        </Notice>
      ) : !p.analysis ? (
        <Notice icon={<Icon name="file-text" size={24} color="var(--text-tertiary)" />} title="Start with your idea"
          actions={<Link href={`/projects/${p.id}`}>Go to your project</Link>}>
          We need to read your idea before we can find segments.
        </Notice>
      ) : rows.length === 0 ? (
        <Notice icon={<Icon name="layers" size={24} color="var(--text-tertiary)" />} title="No segments yet"
          actions={<ActionButton action={find} iconRight="arrow-right" pendingLabel="Starting…">Find segments</ActionButton>}>
          We&apos;ll look for the customer groups worth talking to. This takes a minute or two.
        </Notice>
      ) : null}
      {rows.length > 0 && <div style={{ marginTop: running || p.segments_status === "failed" ? 24 : 0 }}><SegmentList projectId={p.id} rows={rows} /></div>}
    </div>
  );
}
