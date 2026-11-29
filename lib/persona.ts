import type { SegmentType } from "./engine-types";
import type { PersonaRow } from "./data";

/** What the UI needs to show one persona, whether or not it has a full profile. */
export interface PersonaView {
  id: string;
  name: string;
  firstName: string;
  age?: number;
  occupation?: string;
  location?: string;
  segmentType: SegmentType;
  segmentName: string;
  description?: string;
  /** The engine puts this on the preview persona, not on the segment as documented. */
  motivation?: string;
  confidence?: number;
  hasFullProfile: boolean;
  /** Served by app/api/portraits; the key in the query string busts caches when it changes. */
  portraitUrl?: string;
  portraitStatus: PersonaRow["portrait_status"];
}

function toAge(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function personaView(p: PersonaRow): PersonaView {
  const full = p.full_profile;
  const d = full?.demographics;
  const name = full?.name || p.persona_name;
  return {
    id: p.id,
    name,
    firstName: name.split(/\s+/)[0],
    age: toAge(d?.age),
    occupation: d?.occupation || p.preview?.occupation,
    location: d?.location || p.preview?.location,
    segmentType: p.segment_type,
    segmentName: p.segment_name,
    description: p.preview?.preview_description || p.segment.driving_motivation || p.segment.description,
    motivation: p.segment.driving_motivation || p.preview?.driving_motivation,
    confidence: full?.confidence_score,
    hasFullProfile: !!full,
    portraitUrl: p.portrait_key ? `/api/portraits/${p.id}?v=${encodeURIComponent(p.portrait_key.split("/").pop()!)}` : undefined,
    portraitStatus: p.portrait_status,
  };
}

/** A segment trait the engine describes in prose, reduced to 1–4 for a meter; `detail` is the full sentence. */
export interface SegmentLevel {
  label: string;
  value: 1 | 2 | 3 | 4;
  detail: string;
}

const intensities: Record<string, SegmentLevel["value"]> = { low: 1, moderate: 2, medium: 2, high: 3, "very high": 4, extreme: 4, critical: 4 };
// A range is "Low to Medium", "Medium-High" or "Moderate/High"; a spaced hyphen is the engine's separator ("High - constant worry").
const intensity = /^\s*(very high|extreme|critical|high|moderate|medium|low)(?:(?:\s+to\s+|-|\s*[–/]\s*)(very high|extreme|critical|high|moderate|medium|low))?\b/i;

/** key_characteristics.problem_intensity opens with a level ("Low to Medium - not seeking…"); a range counts as its upper end. */
export function painLevel(text: unknown): SegmentLevel | undefined {
  const m = typeof text === "string" ? text.match(intensity) : null;
  if (!m) return undefined;
  const label = m[0].trim();
  return { label: label[0].toUpperCase() + label.slice(1).toLowerCase(), value: intensities[(m[2] ?? m[1]).toLowerCase()], detail: text as string };
}

// A bare singular unit is too loose ("day-to-day support"), so it needs "a", "one", "this" or "next" before it.
const horizons: [RegExp, string, SegmentLevel["value"]][] = [
  [/\b(immediate(ly)?|urgent(ly)?|asap)\b/gi, "Immediate", 4],
  [/\b(short[- ]term|days|weeks|(a|one|this|next)\s+(day|week))\b/gi, "Within weeks", 3],
  [/\b(medium[- ]term|months|(a|one|this|next)\s+month)\b/gi, "Within months", 2],
  [/\b(long[- ]term|years|(a|one|this|next)\s+year)\b/gi, "Long term", 1],
];

/** "Not urgent", "no immediate need": the phrase right after a negation says what the horizon isn't. */
const negated = /\b(not|no|isn't|without)\s+(\w+\s+)?$/i;

/**
 * key_characteristics.time_horizon is a sentence that may or may not open with a level, and the
 * level can mislead ("Medium - needs a solution within weeks"), so the earliest time phrase wins.
 */
export function urgencyLevel(text: unknown): SegmentLevel | undefined {
  if (typeof text !== "string") return undefined;
  let best: { at: number; label: string; value: SegmentLevel["value"] } | undefined;
  for (const [re, label, value] of horizons) {
    const at = [...text.matchAll(re)].find((m) => !negated.test(text.slice(0, m.index)))?.index;
    if (at !== undefined && (!best || at < best.at)) best = { at, label, value };
  }
  return best && { label: best.label, value: best.value, detail: text };
}

/** A segment's 0–1 score, or undefined when the engine didn't compute it: it sends 0 then, not null. */
export const segmentScore = (v: number | undefined) => (typeof v === "number" && v > 0 ? v : undefined);

/** A loosely typed engine field, when it holds text worth saying. */
export const asText = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export const asList = (v: string[] | string | undefined): string[] =>
  Array.isArray(v) ? v : v ? v.split(/\s*[,;]\s*/).filter(Boolean) : [];

export function formatSize(n: number | undefined): string {
  if (n == null) return "—";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return Math.round(n / 1e3) + "K";
  return String(n);
}
