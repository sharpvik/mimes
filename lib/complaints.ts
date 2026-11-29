import type { PersonaRow } from "./data";
import type { ProblemSeverity } from "./engine-types";
import { asText } from "./persona";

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

/** Complaints one reply can cite: past two it's a list, not an answer. */
export const MAX_SOURCES = 2;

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

/** The personas and quotes as the assigner reads them, under short labels it can't misspell. */
export function assignerInput(personas: PersonaRow[], quotes: Complaint[]) {
  const people = personas.map((p, i) => {
    const f = p.full_profile;
    const k = p.segment.key_characteristics ?? {};
    const facts = [
      f?.demographics?.occupation || p.preview?.occupation,
      `segment "${p.segment_name}"${p.segment.description ? `: ${p.segment.description}` : ""}`,
      asText(p.segment.driving_motivation) ?? asText(p.preview?.driving_motivation),
      asText(k.problem_intensity) && `problem intensity: ${asText(k.problem_intensity)}`,
      asText(f?.ai_generated_content?.pain_point_analysis),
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
            // Everyone it fits, best fit first; parseAssignments picks one.
            personas: { type: "array", items: { type: "string", enum: personaLabels } },
          },
        },
      },
    },
  };
}

export type Assignment = { quote: string; personas: string[] };

/**
 * Gives each quote to one persona. The model names everyone a quote fits,
 * best fit first; among them it goes to whoever has the fewest so far, so
 * personas with the same problem share the quotes out instead of all telling
 * the same story on a panel. Two things come before that sharing:
 * - a persona that already holds a quote keeps it while it still fits, so a
 *   later match (after a full profile, say) doesn't hand a story one persona
 *   has told to another;
 * - quotes with fewer takers are placed first, so a persona whose only
 *   quotes are shared ones isn't left with none.
 * Every persona gets a list, empty when nothing fit, so "matched, none fit"
 * reads differently from "not matched yet" (null). Labels the model wasn't
 * shown are dropped, whatever the schema promised.
 */
export function parseAssignments(assignments: Assignment[], personas: PersonaRow[], quotes: Complaint[]) {
  const byLabel = new Map(personas.map((p, i) => [personaLabel(i), p.id]));
  const quoteAt = new Map(quotes.map((q, i) => [quoteLabel(i), i]));
  // Who each quote fits. A quote the model names twice fits everyone named either time.
  const fits = new Map<number, string[]>();
  for (const a of assignments) {
    const qi = quoteAt.get(a.quote);
    if (qi === undefined) continue;
    const ids = a.personas.flatMap((label) => byLabel.get(label) ?? []);
    fits.set(qi, [...new Set([...(fits.get(qi) ?? []), ...ids])]);
  }
  const holds = (p: PersonaRow, q: Complaint) => !!p.complaints?.some((c) => c.quote === q.quote);
  const takers = [...fits].flatMap(([qi, ids]) => {
    const holders = ids.filter((id) => holds(personas.find((p) => p.id === id)!, quotes[qi]));
    const among = holders.length ? holders : ids;
    return among.length ? [{ qi, among }] : [];
  });
  const picked = new Map<string, number[]>(personas.map((p) => [p.id, []]));
  for (const { qi, among } of takers.sort((x, y) => x.among.length - y.among.length || x.qi - y.qi)) {
    const open = among.filter((id) => picked.get(id)!.length < MAX_PER_PERSONA);
    // The first of the least loaded: a tie goes to the better fit.
    const to = open.reduce<string | undefined>((best, id) => (best === undefined || picked.get(id)!.length < picked.get(best)!.length ? id : best), undefined);
    if (to) picked.get(to)!.push(qi);
  }
  // In the engine's order: themes first, as it ranked them.
  return personas.map((p) => ({ id: p.id, complaints: picked.get(p.id)!.sort((x, y) => x - y).map((qi) => quotes[qi]) }));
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
          // Numbered so a reply can say which ones it retold (resolveSources).
          ...lived.map((c, i) => `[${i + 1}] (${c.theme}) ${c.quote}`),
        ].join("\n")
      : "",
  ].filter(Boolean).join("\n");
}

// What was said so far in an answer cut off mid-JSON: the "reply" string up to its last whole character.
const cutOff = /^\s*\{\s*"reply"\s*:\s*"((?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*)/;

/**
 * What a persona's reply call returns: what they said, and the numbers of the
 * experiences they retold. An answer cut off by the token limit keeps the
 * words that made it out, without sources, as a plain-text answer would.
 */
export function parseReply(output: string): { text: string; numbers: unknown[] } | undefined {
  let said: unknown;
  let numbers: unknown = [];
  try {
    const o = JSON.parse(output) as { reply?: unknown; sources?: unknown } | null;
    said = o?.reply;
    numbers = o?.sources;
  } catch {
    const m = output.match(cutOff);
    // The pattern only matches whole escapes, so this parses.
    said = m ? JSON.parse(`"${m[1]}"`) : undefined;
  }
  const text = typeof said === "string" ? said.trim() : "";
  return text ? { text, numbers: Array.isArray(numbers) ? numbers : [] } : undefined;
}

/**
 * The complaints a reply says it retold, by their numbers in painPointsSection.
 * A number only ever resolves to this persona's own list: anything else the
 * model answers is dropped, so a reply can't carry a source it wasn't given.
 */
export function resolveSources(numbers: unknown[], complaints: Complaint[] | null | undefined): Complaint[] {
  const own = complaints ?? [];
  const picked = new Set<number>();
  for (const n of numbers) {
    if (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= own.length) picked.add(n);
  }
  return [...picked].slice(0, MAX_SOURCES).map((n) => own[n - 1]);
}
