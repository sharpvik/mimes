import type { ReactNode } from "react";
import { checkSeverityAction } from "@/app/actions";
import { ActionButton } from "@/components/app/ActionButton";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { CardHeading } from "@/components/app/CardHeading";
import { Badge } from "@/components/ds/Badge";
import { Card } from "@/components/ds/Card";
import { Icon } from "@/components/ds/Icon";
import { ScoreBar } from "@/components/ds/ScoreBar";
import type { ProjectRow } from "@/lib/data";
import { NO_EVIDENCE } from "@/lib/engine";
import type { ProblemSeverity } from "@/lib/engine-types";

// How badly people need this: the engine's severity score for the project's
// problem, grounded in complaints it found online. Scored in the background
// after each analysis (lib/runs.ts); this polls while a run is going.

const CLASS = {
  critical: { label: "Critical problem", tone: "danger" },
  moderate: { label: "Moderate problem", tone: "warning" },
  minor: { label: "Minor problem", tone: "neutral" },
} as const;

/** Quotes shown per complaint theme before "more". */
const QUOTES_SHOWN = 2;

export function Severity({ project: p }: { project: ProjectRow }) {
  const s = p.severity;
  const running = p.severity_status === "running";
  const failed = p.severity_status === "failed";
  // The same wording would find nothing again; what helps is rewording the idea and analyzing it again.
  const retry = failed && p.severity_error !== NO_EVIDENCE;
  const check = checkSeverityAction.bind(null, p.id);
  return (
    <Card style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {running && <AutoRefresh />}
      <CardHeading icon="gauge" aside={running && s ? <Badge tone="accent" dot>Updating…</Badge> : undefined}>How badly people need this</CardHeading>

      {failed && (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", padding: 14, borderRadius: 14, background: "var(--danger-soft)" }}>
          <span style={{ flex: 1, minWidth: 200, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>
            {s ? "We couldn't score the latest version of your idea. " : "We couldn't score this problem. "}{p.severity_error}
            {s && " The score below is from an earlier version."}
          </span>
          {retry && <ActionButton action={check} size="sm" variant="secondary" icon="refresh-cw" pendingLabel="Starting…">Try again</ActionButton>}
        </div>
      )}

      {!s && running && (
        <p style={{ margin: 0, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>
          Reading what people say online about this problem: forums, reviews, Reddit. This takes about a minute.
        </p>
      )}
      {!s && !running && !failed && (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <p style={{ margin: 0, flex: 1, minWidth: 200, font: "var(--type-body-sm)", color: "var(--text-secondary)" }}>
            See how urgent, painful and frequent this problem is, from what people complain about online. Takes about a minute.
          </p>
          <ActionButton action={check} size="sm" icon="search" pendingLabel="Starting…">Check it</ActionButton>
        </div>
      )}

      {s && <Score s={s} />}
    </Card>
  );
}

/** The score and why on the left, what people actually said on the right; one column when narrow. */
function Score({ s }: { s: ProblemSeverity }) {
  const c = CLASS[s.severity_classification] ?? CLASS.minor;
  const voices = s.complaint_themes.length > 0 || s.sources.length > 0;
  const column = { display: "flex", flexDirection: "column", gap: 18, minWidth: 0 } as const;
  return (
    // Columns follow the card's own width, not the screen's: it can be narrow beside a sidebar.
    <div style={{ display: "grid", gridTemplateColumns: voices ? "repeat(auto-fit, minmax(min(100%, 380px), 1fr))" : "minmax(0, 1fr)", gap: 32, alignItems: "start" }}>
      <div style={column}>
        <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
            <span style={{ font: "700 40px/1 var(--font-sans)", letterSpacing: "var(--tracking-snug)" }}>
              {Math.round(s.overall_score)}<span style={{ font: "500 16px/1 var(--font-sans)", color: "var(--text-tertiary)" }}> / 100</span>
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Badge tone={c.tone} dot>{c.label}</Badge>
              <Badge tone={s.go_no_go === "go" ? "success" : "neutral"}>{s.go_no_go === "go" ? "Worth pursuing" : "Weak case"}</Badge>
            </div>
          </div>
          <p style={{ margin: 0, flex: 1, minWidth: 220, font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{s.final_verdict}</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 16 }}>
          <Dimension label="Urgency" value={s.urgency_score} why={s.urgency_justification} />
          <Dimension label="Intensity" value={s.intensity_score} why={s.intensity_justification} />
          <Dimension label="Frequency" value={s.frequency_score} why={s.frequency_justification} note={s.expected_cadence} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: 14 }}>
          <Fact icon="wrench" title="What people do today" text={s.most_common_workaround} />
          <Fact icon="banknote" title="Money on the table" text={s.economic_signal} />
        </div>
      </div>

      {voices && (
        <div style={column}>
          {s.complaint_themes.length > 0 && (
            <Section title="What people complain about">
              {s.complaint_themes.map((t, i) => <Theme key={`${i}:${t.theme}`} theme={t} />)}
            </Section>
          )}
          {s.sources.length > 0 && (
            <Section title={`Sources (${s.sources.length})`}>
              <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
                {s.sources.map((x) => (
                  <li key={x.url} style={{ font: "var(--type-body-sm)", display: "flex", gap: 8, minWidth: 0 }}>
                    <span style={{ color: "var(--text-tertiary)", flexShrink: 0 }}>{x.platform}</span>
                    <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.title || x.url}</a>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Dimension({ label, value, why, note }: { label: string; value: number; why: string; note?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", font: "var(--type-label)" }}>
        <span>{label}</span>
        <span>{value.toFixed(1)}<span style={{ color: "var(--text-tertiary)", fontWeight: 500 }}> / 10</span></span>
      </div>
      <ScoreBar value={value} max={10} showValue={false} tone={value >= 7 ? "accent" : value >= 4 ? "warning" : "neutral"} />
      <span style={{ font: "var(--type-caption)", color: "var(--text-secondary)", textWrap: "pretty" }}>{why}</span>
      {note && <span style={{ font: "var(--type-caption)", color: "var(--text-tertiary)", textWrap: "pretty" }}>{note}</span>}
    </div>
  );
}

function Fact({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 14, borderRadius: 14, background: "var(--bg-sunken)" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, font: "var(--type-label)" }}><Icon name={icon} size={15} color="var(--text-tertiary)" />{title}</span>
      <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{text}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, borderTop: "1px solid var(--border-subtle)", paddingTop: 16 }}>
      <span style={{ font: "var(--type-label)" }}>{title}</span>
      {children}
    </div>
  );
}

function Theme({ theme: t }: { theme: ProblemSeverity["complaint_themes"][number] }) {
  // Evidence without a source is our own problem statement echoed back, not something anyone said.
  const quotes = t.evidence.filter((e) => e.source_url);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ font: "600 14px/20px var(--font-sans)" }}>{t.theme}</span>
        <span style={{ font: "var(--type-body-sm)", color: "var(--text-secondary)", textWrap: "pretty" }}>{t.description}</span>
      </div>
      {quotes.slice(0, QUOTES_SHOWN).map((e, i) => <Quote key={i} e={e} />)}
      {quotes.length > QUOTES_SHOWN && (
        <details>
          <summary style={{ cursor: "pointer", font: "600 13px/18px var(--font-sans)", color: "var(--text-link)" }}>{quotes.length - QUOTES_SHOWN} more</summary>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {quotes.slice(QUOTES_SHOWN).map((e, i) => <Quote key={i} e={e} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function Quote({ e }: { e: ProblemSeverity["complaint_themes"][number]["evidence"][number] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingLeft: 12, borderLeft: "2px solid var(--border-strong)" }}>
      <span style={{ font: "400 14px/20px var(--font-sans)", textWrap: "pretty" }}>&ldquo;{e.quote}&rdquo;</span>
      <a href={e.source_url!} target="_blank" rel="noopener noreferrer nofollow" style={{ font: "var(--type-caption)", color: "var(--text-tertiary)" }}>{e.source_platform}</a>
    </div>
  );
}
