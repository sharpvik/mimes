import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { deleteProjectAction, findSegmentsAction, reanalyzeProjectAction } from "@/app/actions";
import { ActionButton } from "@/components/app/ActionButton";
import { DeleteProjectButton } from "@/components/app/DeleteProjectButton";
import { PageHeader, PageSkeleton } from "@/components/app/PageHeader";
import { ProjectLogo } from "@/components/app/LogoPicker";
import { ProjectForm } from "@/components/app/ProjectForm";
import { Severity } from "@/components/app/Severity";
import { Badge } from "@/components/ds/Badge";
import { Card } from "@/components/ds/Card";
import { Icon } from "@/components/ds/Icon";
import * as data from "@/lib/data";
import { logoUrl } from "@/lib/logos";

export const metadata: Metadata = { title: "Project" };

export default function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Project params={params} />
    </Suspense>
  );
}

async function Project({ params }: Pick<PageProps<"/projects/[projectId]">, "params">) {
  await connection();
  const { projectId } = await params;
  const p = await data.getProject(projectId);
  if (!p) notFound();
  const a = p.analysis;
  return (
    <div>
      <PageHeader eyebrow="Project"
        title={<span style={{ display: "flex", alignItems: "center", gap: 16 }}><ProjectLogo projectId={p.id} name={p.name} src={logoUrl(p)} />{p.name}</span>}
        sub="Here's your idea and how we read it. Change anything on the left and run it again if we got it wrong."
        actions={<DeleteProjectButton name={p.name} action={deleteProjectAction.bind(null, p.id)} />} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 24, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, minWidth: 0 }}>
          <ProjectForm action={reanalyzeProjectAction.bind(null, p.id)} submitLabel="Analyze again" initial={p} />
          {a && <Severity project={p} />}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, font: "var(--type-h3)" }}>Here&apos;s how we read it</h2>
            {a && p.analysis_ms != null && <Badge tone="success" dot>Done in {Math.max(1, Math.round(p.analysis_ms / 1000))}s</Badge>}
          </div>
          {p.analysis_error && (
            <Card tone="sunken" style={{ background: "var(--danger-soft)", display: "flex", gap: 12 }}>
              <Icon name="circle-alert" size={18} color="var(--danger)" style={{ marginTop: 2 }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ font: "var(--type-label)" }}>We couldn&apos;t read your idea{a ? " this time" : ""}.</span>
                <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>{p.analysis_error} Try &ldquo;Analyze again&rdquo;.</span>
              </div>
            </Card>
          )}
          {a && (
            <>
              <Block icon="file-text" title="Summary" text={a.summary} />
              <div className="grid-2" style={{ gap: 14 }}>
                <Block icon="circle-alert" title="Problem" text={a.problemStatement} />
                <Block icon="lightbulb" title="Solution" text={a.solution} />
              </div>
              <Block icon="workflow" title="How it works" text={a.howItWorks} />
              <SegmentsCta project={p} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Block({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ width: 32, height: 32, borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} size={17} />
        </span>
        <span style={{ font: "var(--type-title)" }}>{title}</span>
      </div>
      <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{text}</p>
    </Card>
  );
}

function SegmentsCta({ project: p }: { project: data.ProjectRow }) {
  const segments = `/projects/${p.id}/segments`;
  const [title, sub] = {
    none: ["Looks right? Let's find your customers.", "This takes a minute or two. We'll let you know when they're ready."],
    running: ["Finding your segments…", "This takes a minute or two. You can keep working meanwhile."],
    ready: ["Your segments are ready.", "Each one comes with a persona you can interview."],
    failed: ["We couldn't find your segments.", p.segments_error ?? "Something went wrong. Try again."],
  }[p.segments_status];
  return (
    <Card tone="accent" style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <div style={{ font: "var(--type-title)", color: "var(--blue-700)" }}>{title}</div>
        <div style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>{sub}</div>
      </div>
      {p.segments_status === "none" || p.segments_status === "failed" ? (
        <ActionButton action={findSegmentsAction.bind(null, p.id)} iconRight="arrow-right" pendingLabel="Starting…">
          {p.segments_status === "failed" ? "Try again" : "Find segments"}
        </ActionButton>
      ) : (
        <Link href={segments} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 18px", borderRadius: 999, background: "var(--accent)", color: "var(--text-on-accent)", font: "600 14px/1 var(--font-sans)", textDecoration: "none" }}>
          {p.segments_status === "ready" ? "See segments" : "Watch progress"}
          <Icon name="arrow-right" size={18} />
        </Link>
      )}
    </Card>
  );
}
