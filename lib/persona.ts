import type { ChatPersona, ChatProject, SegmentType } from "./engine-types";
import type { PersonaRow, ProjectRow } from "./data";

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

/** The persona as /api/avatar/chat wants it, from whatever we have. */
export function chatPersona(p: PersonaRow): ChatPersona {
  const full = p.full_profile;
  const d = full?.demographics;
  const ps = full?.psychographics;
  return {
    persona_name: full?.name || p.persona_name,
    occupation: d?.occupation || p.preview?.occupation,
    age: d?.age,
    location: d?.location || p.preview?.location,
    income: d?.income,
    gender: d?.gender || p.segment.segment_gender,
    education: d?.education,
    languages: d?.languages,
    family_status: d?.family_status,
    spending_behavior: full?.market_insights?.spending_behavior,
    solution_narrative: full?.ai_generated_content?.solution_narrative || p.segment.driving_motivation,
    key_pain_points: ps?.frustrations,
    psychographics: ps && {
      goals: ps.goals,
      values: ps.values,
      motivations: ps.motivations,
      frustrations: ps.frustrations,
    },
  };
}

export function chatProject(p: ProjectRow): ChatProject {
  return {
    name: p.name,
    businessIdea: p.business_idea,
    region: p.region,
    problem: p.analysis?.problemStatement,
    solution: p.analysis?.solution,
    howItWorks: p.analysis?.howItWorks,
    developmentStage: p.development_stage,
  };
}

export function otherPersonas(all: PersonaRow[], exceptId: string) {
  return all
    .filter((p) => p.id !== exceptId)
    .slice(0, 4)
    .map((p) => ({ persona_name: p.full_profile?.name || p.persona_name, occupation: personaView(p).occupation }));
}

export function formatSize(n: number | undefined): string {
  if (n == null) return "—";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return Math.round(n / 1e3) + "K";
  return String(n);
}
