import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice, PageHeader, PageSkeleton } from "@/components/app/PageHeader";
import { Icon } from "@/components/ds/Icon";
import { PersonaAvatar } from "@/components/ds/PersonaAvatar";
import * as data from "@/lib/data";
import { personaView } from "@/lib/persona";

export const metadata: Metadata = { title: "Interviews" };

export default function InterviewsPage({ params }: PageProps<"/projects/[projectId]/interviews">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Interviews params={params} />
    </Suspense>
  );
}

async function Interviews({ params }: Pick<PageProps<"/projects/[projectId]/interviews">, "params">) {
  await connection();
  const { projectId } = await params;
  const [p, personas, recent] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId), data.recentInterviews(projectId)]);
  if (!p) notFound();
  const views = new Map(personas.map((x) => [x.id, personaView(x)]));
  const talked = recent.flatMap((r) => (views.has(r.persona_id) ? [{ ...r, v: views.get(r.persona_id)! }] : []));
  const notYet = personas.filter((x) => !recent.some((r) => r.persona_id === x.id)).map((x) => views.get(x.id)!);
  const base = `/projects/${p.id}`;
  return (
    <div style={{ maxWidth: 820 }}>
      <PageHeader eyebrow="Interviews" title="Your conversations" sub="Pick up where you left off, or start talking to someone new." />
      {personas.length === 0 ? (
        <Notice icon={<Icon name="message-circle" size={24} color="var(--text-tertiary)" />} title="Nobody to talk to yet"
          actions={<Link href={`${base}/segments`}>Find your segments</Link>}>
          Interviews start from a persona, and personas come from your segments.
        </Notice>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {talked.length > 0 && (
            <Section title="Recent">
              {talked.map((t) => (
                <Row key={t.persona_id} href={`${base}/interviews/${t.persona_id}`} name={t.v.name} src={t.v.portraitUrl}
                  line={(t.last_role === "user" ? "You: " : "") + (t.last_content || (t.last_images ? (t.last_images === 1 ? "Sent an image" : `Sent ${t.last_images} images`) : ""))} meta={`${t.count} message${t.count === 1 ? "" : "s"}`} />
              ))}
            </Section>
          )}
          {notYet.length > 0 && (
            <Section title={talked.length ? "Not interviewed yet" : "Start with anyone"}>
              {notYet.map((v) => (
                <Row key={v.id} href={`${base}/interviews/${v.id}`} name={v.name} src={v.portraitUrl} line={[v.occupation, v.location].filter(Boolean).join(" · ")} meta="Say hi" />
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <h2 style={{ margin: "0 0 4px", font: "600 13px/18px var(--font-sans)", color: "var(--text-tertiary)" }}>{title}</h2>
      <div style={{ background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-1)", padding: 6 }}>{children}</div>
    </section>
  );
}

function Row({ href, name, src, line, meta }: { href: string; name: string; src?: string; line: string; meta: string }) {
  return (
    <Link href={href} className="sidebar-link" style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: 14, textDecoration: "none", color: "inherit" }}>
      <PersonaAvatar name={name} src={src} size={40} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ font: "var(--type-label)", color: "var(--text-primary)" }}>{name}</span>
        <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{line}</span>
      </span>
      <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", whiteSpace: "nowrap" }}>{meta}</span>
      <Icon name="chevron-right" size={16} color="var(--text-tertiary)" />
      <style>{`.sidebar-link:hover { background: var(--surface-hover); text-decoration: none !important; }`}</style>
    </Link>
  );
}
