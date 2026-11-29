import type { PersonaRow } from "./data";
import type { ProblemSeverity } from "./engine-types";

// Complaints the severity run found online, matched to the personas who
// would say them about their own lives. The model call is in
// lib/complaint-runs.ts; this file is what can be checked without one.

/** One quote from the web, attached to a persona. */
export interface Complaint {
  quote: string;
  theme: string;
  source_url: string;
  source_platform: string;
}

/** Quotes kept per persona: enough to ground it, few enough that it isn't one long complaint. */
export const MAX_PER_PERSONA = 12;

/** Only links a browser should follow: the URL comes from the open web, through the engine. */
const isWebUrl = (u: string | null | undefined): u is string => {
  try {
    return !!u && ["http:", "https:"].includes(new URL(u).protocol);
  } catch {
    return false;
  }
};

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Every quote someone actually wrote, once. Evidence without a source is our
 * own problem statement echoed back, a source that isn't a web page is
 * nothing to link to, and the engine often files one quote under two themes:
 * the first theme keeps it.
 */
export function collectQuotes(severity: ProblemSeverity | null | undefined): Complaint[] {
  const seen = new Set<string>();
  const out: Complaint[] = [];
  for (const t of severity?.complaint_themes ?? []) {
    for (const e of t.evidence ?? []) {
      const quote = e.quote?.trim();
      const key = quote && norm(quote);
      if (!key || !isWebUrl(e.source_url) || seen.has(key)) continue;
      seen.add(key);
      out.push({ quote, theme: t.theme, source_url: e.source_url, source_platform: e.source_platform });
    }
  }
  return out;
}

const personaLabel = (i: number) => `P${i + 1}`;
const quoteLabel = (i: number) => `Q${i + 1}`;

const trait = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** The personas and quotes as the assigner reads them, under short labels it can't misspell. */
export function assignerInput(personas: PersonaRow[], quotes: Complaint[]) {
  const people = personas.map((p, i) => {
    const f = p.full_profile;
    const k = p.segment.key_characteristics ?? {};
    const facts = [
      f?.demographics?.occupation || p.preview?.occupation,
      `segment "${p.segment_name}"${p.segment.description ? `: ${p.segment.description}` : ""}`,
      trait(p.segment.driving_motivation || p.preview?.driving_motivation),
      trait(k.problem_intensity) && `problem intensity: ${trait(k.problem_intensity)}`,
      trait(f?.ai_generated_content?.pain_point_analysis),
    ].filter(Boolean);
    return `${personaLabel(i)}: ${f?.name || p.persona_name} (${p.segment_type}). ${facts.join(". ")}`;
  });
  const lines = quotes.map((q, i) => `${quoteLabel(i)} [${q.theme}]: ${q.quote}`);
  return {
    text: `Personas:\n${people.join("\n")}\n\nQuotes:\n${lines.join("\n")}`,
    personaLabels: personas.map((_, i) => personaLabel(i)),
    quoteLabels: quotes.map((_, i) => quoteLabel(i)),
  };
}

/** The strict output schema: labels are enums, so the model can only name what it was shown. */
export function assignmentSchema(personaLabels: string[], quoteLabels: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["assignments"],
    properties: {
      assignments: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["quote", "personas"],
          properties: {
            quote: { type: "string", enum: quoteLabels },
            personas: { type: "array", items: { type: "string", enum: personaLabels } },
          },
        },
      },
    },
  };
}

export type Assignment = { quote: string; personas: string[] };

/**
 * Maps the model's labels back to the personas and quotes it was shown.
 * Every persona gets a list, empty when nothing fit, so "matched, none fit"
 * reads differently from "not matched yet" (null). Labels it wasn't shown
 * are dropped, whatever the schema promised.
 */
export function parseAssignments(assignments: Assignment[], personas: PersonaRow[], quotes: Complaint[]) {
  const byLabel = new Map(personas.map((p, i) => [personaLabel(i), p.id]));
  const quoteAt = new Map(quotes.map((q, i) => [quoteLabel(i), i]));
  const picked = new Map<string, Set<number>>(personas.map((p) => [p.id, new Set()]));
  for (const a of assignments) {
    const qi = quoteAt.get(a.quote);
    if (qi === undefined) continue;
    for (const label of a.personas) {
      const id = byLabel.get(label);
      if (id) picked.get(id)!.add(qi);
    }
  }
  // In the engine's order: themes first, as it ranked them.
  return personas.map((p) => ({
    id: p.id,
    complaints: [...picked.get(p.id)!].sort((a, b) => a - b).slice(0, MAX_PER_PERSONA).map((i) => quotes[i]),
  }));
}

/**
 * The persona's pain points for its prompt: what its profile says hurts, and
 * the complaints from the web that are now its own experience.
 */
export function painPointsSection(analysis: string | null | undefined, complaints: Complaint[] | null | undefined): string {
  const prose = analysis?.trim();
  const lived = complaints ?? [];
  if (!prose && !lived.length) return "";
  return [
    "## Your pain points",
    prose,
    lived.length
      ? [
          "What you've been through. These happened to you or your business. Bring them up in your own words when they're relevant, with numbers that fit your own work; never repeat them word for word or say where they came from.",
          ...lived.map((c) => `- (${c.theme}) ${c.quote}`),
        ].join("\n")
      : "",
  ].filter(Boolean).join("\n");
}
