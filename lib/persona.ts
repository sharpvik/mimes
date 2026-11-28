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
    confidence: full?.confidence_score,
    hasFullProfile: !!full,
    portraitUrl: p.portrait_key ? `/api/portraits/${p.id}?v=${encodeURIComponent(p.portrait_key.split("/").pop()!)}` : undefined,
    portraitStatus: p.portrait_status,
  };
}

export const asList = (v: string[] | string | undefined): string[] =>
  Array.isArray(v) ? v : v ? v.split(/\s*[,;]\s*/).filter(Boolean) : [];

export function formatSize(n: number | undefined): string {
  if (n == null) return "—";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return Math.round(n / 1e3) + "K";
  return String(n);
}
