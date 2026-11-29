import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ComponentProps, type ReactNode } from "react";
import { generatePortraitsAction, writeFullProfileAction } from "@/app/actions";
import { ActionButton } from "@/components/app/ActionButton";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { PageSkeleton } from "@/components/app/PageHeader";
import { Badge } from "@/components/ds/Badge";
import { Card } from "@/components/ds/Card";
import { TypingDots } from "@/components/ds/chat";
import { ConfidenceMeter } from "@/components/ds/ConfidenceMeter";
import { Icon } from "@/components/ds/Icon";
import { PersonaAvatar } from "@/components/ds/PersonaAvatar";
import { ScoreBar } from "@/components/ds/ScoreBar";
import { matchMissingComplaints } from "@/lib/complaint-runs";
import type { Complaint } from "@/lib/complaints";
import * as data from "@/lib/data";
import type { Persona } from "@/lib/engine-types";
import { asList, formatSize, personaView, segmentScore } from "@/lib/persona";
import { portraitsEnabled } from "@/lib/portraits";
import { TabPanels } from "@/components/app/TabPanels";

export const metadata: Metadata = { title: "Persona" };

export default function PersonaPage({ params }: PageProps<"/projects/[projectId]/personas/[personaId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Pick<PageProps<"/projects/[projectId]/personas/[personaId]">, "params">) {
  await connection();
  const { projectId, personaId } = await params;
  const row = await data.getPersona(projectId, personaId);
  if (!row) notFound();
  await matchMissingComplaints(projectId);
  const v = personaView(row);
  const full = row.full_profile;
  const base = `/projects/${projectId}`;
  return (
    <div>
      {(row.full_status === "running" || row.portrait_status === "running") && <AutoRefresh />}
      <Link href={`${base}/personas`} style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 18, font: "500 13px/18px var(--font-sans)", color: "var(--text-tertiary)" }}>
        <Icon name="arrow-left" size={16} />
        All personas
      </Link>
      <Card padding={28} style={{ display: "flex", gap: 28, alignItems: "center", marginBottom: 22, flexWrap: "wrap" }}>
        <Portrait row={row} v={v} />
        <div style={{ flex: 1, minWidth: 260, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Badge tone={v.segmentType.toLowerCase()}>{v.segmentType}</Badge>
            <Badge>{v.segmentName}</Badge>
          </div>
          <h1 style={{ margin: 0, font: "var(--type-h1)", letterSpacing: "var(--tracking-tight)" }}>
            {v.name}
            {v.age && <span style={{ fontWeight: 500, color: "var(--text-tertiary)" }}>, {v.age}</span>}
          </h1>
          <span style={{ font: "var(--type-body)", color: "var(--text-secondary)" }}>{[v.occupation, v.location].filter(Boolean).join(" · ")}</span>
          {v.motivation && (
            <p style={{ margin: "6px 0 0", font: "400 16px/24px var(--font-sans)", color: "var(--text-primary)", textWrap: "pretty", maxWidth: 620 }}>{v.motivation}</p>
          )}
        </div>
        <div className="persona-hero-actions" style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-end" }}>
          {v.confidence != null && <ConfidenceMeter value={v.confidence} />}
          <Link href={`${base}/interviews/${row.id}`} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 48, padding: "0 24px", borderRadius: 999, background: "var(--accent)", color: "var(--text-on-accent)", font: "600 15px/1 var(--font-sans)", textDecoration: "none", boxShadow: "var(--shadow-1)" }}>
            <Icon name="message-circle" size={18} />
            Interview {v.firstName}
          </Link>
        </div>
      </Card>
      {v.confidence != null && v.confidence < 0.6 && (
        <p style={{ margin: "-8px 0 18px", font: "var(--type-caption)", color: "var(--text-tertiary)" }}>Directional. Double-check with real users.</p>
      )}
      {full ? <FullProfile row={row} full={full} firstName={v.firstName} /> : <Sketch row={row} firstName={v.firstName} />}
    </div>
  );
}

function Portrait({ row, v }: { row: data.PersonaRow; v: ReturnType<typeof personaView> }) {
  const paint = generatePortraitsAction.bind(null, row.project_id, row.id);
  const running = row.portrait_status === "running";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <span style={{ position: "relative", display: "inline-flex" }}>
        <PersonaAvatar name={v.name} src={v.portraitUrl} size={120} />
        {running && (
          <span style={{ position: "absolute", inset: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "oklch(1 0 0 / 0.6)" }}>
            <TypingDots />
          </span>
        )}
      </span>
      {portraitsEnabled() && !running && (
        <ActionButton action={paint} icon={v.portraitUrl ? "refresh-cw" : "image"} variant="ghost" size="sm" pendingLabel="Starting…">
          {row.portrait_status === "failed" ? "Try again" : v.portraitUrl ? "New portrait" : "Paint portrait"}
        </ActionButton>
      )}
      {row.portrait_status === "failed" && row.portrait_error && (
        <span style={{ maxWidth: 160, textAlign: "center", font: "var(--type-caption)", color: "var(--danger)" }}>{row.portrait_error}</span>
      )}
    </div>
  );
}

function Sketch({ row, firstName }: { row: data.PersonaRow; firstName: string }) {
  const write = writeFullProfileAction.bind(null, row.project_id, row.id);
  const s = row.segment;
  return (
    <div className="grid-main-aside">
      <Card style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {row.full_status === "running" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}><TypingDots /><span style={{ font: "var(--type-title)" }}>Writing {firstName}&apos;s full profile…</span></div>
            <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>This takes a minute or two. The page updates by itself, and you can interview {firstName} meanwhile.</p>
          </>
        ) : (
          <>
            <div style={{ font: "var(--type-title)" }}>We&apos;ve only sketched {firstName} so far</div>
            <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>
              {row.preview?.preview_description ?? s.description} A full profile adds {firstName}&apos;s background, goals, frustrations and where to find people like them.
            </p>
            {row.full_status === "failed" && (
              <p role="alert" style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--danger)" }}>Last try didn&apos;t work: {row.full_error}</p>
            )}
            <div><ActionButton action={write} icon="sparkles" variant="soft" pendingLabel="Starting…">{row.full_status === "failed" ? "Try again" : "Write the full profile"}</ActionButton></div>
          </>
        )}
      </Card>
      <SegmentFacts segment={s} />
    </div>
  );
}

function SegmentFacts({ segment: s }: { segment: data.PersonaRow["segment"] }) {
  return (
    <Card tone="sunken" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ font: "var(--type-title)" }}>Their segment</div>
      <Score label="Business fit" value={s.business_fit_score} />
      <Score label="Ease of reach" value={s.accessibility_score} tone="neutral" />
      <Score label="Obtainable share" value={s.market_share_potential} tone="success" />
      <Fact k="Estimated size" v={formatSize(s.estimated_size)} mono />
    </Card>
  );
}

/** A bar for a 0–1 score the engine computed; nothing for one it sent as 0. */
function Score({ label, value, tone }: { label: string; value: number | undefined; tone?: ComponentProps<typeof ScoreBar>["tone"] }) {
  const v = segmentScore(value);
  return v ? <ScoreBar label={label} value={v} tone={tone} /> : null;
}

function FullProfile({ row, full, firstName }: { row: data.PersonaRow; full: Persona; firstName: string }) {
  const d = full.demographics ?? {};
  const ps = full.psychographics ?? {};
  const m = full.market_insights ?? {};
  const ai = full.ai_generated_content ?? {};
  const facts = (
    <Card tone="sunken" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {d.income && <Fact k="Income" v={d.income + (d.income_source ? ` · ${d.income_source}` : "")} />}
      {d.education && <Fact k="Education" v={d.education} />}
      {d.family_status && <Fact k="Family" v={d.family_status} />}
      {d.location && <Fact k="Location" v={d.location} />}
      {d.languages && <Fact k="Languages" v={d.languages} />}
      {d.gender && <Fact k="Gender" v={d.gender} />}
    </Card>
  );
  const tabs = [
    {
      value: "overview",
      label: "Overview",
      content: (
        <div className="grid-main-aside">
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {ai.bio && <Prose title={`About ${firstName}`} text={ai.bio} />}
            <div className="grid-2">
              <List title="Goals" items={asList(ps.goals)} icon="target" />
              <List title="Frustrations" items={asList(ps.frustrations)} icon="frown" />
            </div>
          </div>
          {facts}
        </div>
      ),
    },
    {
      value: "psych",
      label: "What drives them",
      content: (
        <div className="grid-2">
          <List title="Motivations" items={asList(ps.motivations)} icon="heart" />
          <List title="Values" items={asList(ps.values)} icon="sparkles" />
          <List title="Personality" items={asList(ps.personality_traits)} icon="smile" />
          <List title="Lifestyle" items={asList(ps.lifestyle_preferences)} icon="coffee" />
        </div>
      ),
    },
    {
      value: "market",
      label: "Market",
      content: (
        <div className="grid-2">
          <SegmentFacts segment={row.segment} />
          <List title="Where to find them" items={asList(m.marketing_channels)} icon="megaphone" />
          <Card style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ font: "var(--type-title)" }}>Money</div>
            {m.spending_behavior && <Fact k="How they spend" v={m.spending_behavior} />}
            {m.avg_customer_value != null && <Fact k="Average customer value" v={String(m.avg_customer_value)} />}
            {/* The engine sends a 0–1 number, the reference a string. */}
            {typeof m.growth_potential === "string" ? m.growth_potential && <Fact k="Growth potential" v={m.growth_potential} />
              : <Score label="Growth potential" value={m.growth_potential} tone="success" />}
          </Card>
          <List title="Competitive threats" items={asList(m.competitive_threats)} icon="swords" />
        </div>
      ),
    },
    {
      value: "insights",
      label: "Insights",
      content: (
        <div className="grid-2">
          <PainPoints text={ai.pain_point_analysis} complaints={row.complaints ?? []} />
          {ai.solution_narrative && <Prose title="How your idea fits" text={ai.solution_narrative} />}
          {ai.competitive_positioning && <Prose title="Positioning" text={ai.competitive_positioning} />}
          {typeof ai.channel_recommendations === "string" ? ai.channel_recommendations && <Prose title="Reaching them" text={ai.channel_recommendations} />
            : <List title="Reaching them" items={ai.channel_recommendations ?? []} icon="send" />}
        </div>
      ),
    },
  ];
  return <TabPanels tabs={tabs} />;
}

function Fact({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{k}</span>
      <span style={{ font: mono ? "var(--type-meta)" : "500 14px/20px var(--font-sans)", fontSize: mono ? 14 : undefined }}>{v}</span>
    </div>
  );
}

function List({ title, items, icon }: { title: string; items: string[]; icon: string }): ReactNode {
  if (!items.length) return null;
  return (
    <Card>
      <div style={{ font: "var(--type-title)", marginBottom: 12 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((t) => (
          <div key={t} style={{ display: "flex", gap: 10, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>
            <Icon name={icon} size={16} color="var(--accent)" style={{ marginTop: 2 }} />
            {t}
          </div>
        ))}
      </div>
    </Card>
  );
}

/** What hurts, from the profile, and the complaints from the web this persona now speaks from. */
function PainPoints({ text, complaints }: { text?: string; complaints: Complaint[] }): ReactNode {
  if (!text && !complaints.length) return null;
  return (
    <Prose title="Pain points" text={text}>
      {complaints.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: text ? 16 : 0 }}>
          {complaints.map((c) => (
            <div key={c.quote} style={{ display: "flex", flexDirection: "column", gap: 2, paddingLeft: 12, borderLeft: "2px solid var(--border-strong)" }}>
              <span style={{ font: "400 14px/20px var(--font-sans)", textWrap: "pretty" }}>&ldquo;{c.quote}&rdquo;</span>
              <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>
                {c.theme} · <a href={c.source_url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "inherit" }}>{c.source_platform}</a>
              </span>
            </div>
          ))}
        </div>
      )}
    </Prose>
  );
}

function Prose({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <Card>
      <div style={{ font: "var(--type-title)", marginBottom: 10 }}>{title}</div>
      {text && <p style={{ margin: 0, font: "var(--type-body)", color: "var(--text-secondary)", textWrap: "pretty", whiteSpace: "pre-line" }}>{text}</p>}
      {children}
    </Card>
  );
}
