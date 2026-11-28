import "server-only";
import { one, query } from "./db";
import type { Persona, PreviewPersona, ProjectAnalysis, Segment, SegmentAnalysis, SegmentType } from "./engine-types";

// Persona generation runs after the response is sent. A pod restart kills it
// silently, so a run older than this is reported as stopped rather than
// left spinning forever. The engine's own limit is 300s.
const STALE_RUN_MS = 6 * 60 * 1000;

export type RunStatus = "none" | "running" | "ready" | "failed";

export interface ProjectRow {
  id: string;
  name: string;
  business_idea: string;
  region: string;
  development_stage: string;
  test_focus: string[];
  analysis: ProjectAnalysis | null;
  analysis_error: string | null;
  analysis_ms: number | null;
  segments_status: RunStatus;
  segments_error: string | null;
  segments_started_at: Date | null;
  panel_persona_ids: string[];
  logo_key: string | null;
  created_at: Date;
}

export interface PersonaRow {
  id: string;
  project_id: string;
  rank: number;
  segment_id: string;
  segment_name: string;
  persona_name: string;
  segment_type: SegmentType;
  segment: Segment;
  preview: PreviewPersona | null;
  full_profile: Persona | null;
  full_status: RunStatus;
  full_error: string | null;
  full_started_at: Date | null;
  portrait_key: string | null;
  portrait_status: RunStatus;
  portrait_error: string | null;
  portrait_started_at: Date | null;
}

export interface ProjectInput {
  name: string;
  business_idea: string;
  region: string;
  development_stage: string;
  test_focus: string[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (s: string) => UUID.test(s);

function settle<T extends { status: RunStatus; startedAt: Date | null; error: string | null }>(run: T): T {
  if (run.status === "running" && run.startedAt && Date.now() - run.startedAt.getTime() > STALE_RUN_MS) {
    return { ...run, status: "failed", error: "This run stopped before it finished. Try again." };
  }
  return run;
}

function project(row: ProjectRow | undefined): ProjectRow | undefined {
  if (!row) return undefined;
  const run = settle({ status: row.segments_status, startedAt: row.segments_started_at, error: row.segments_error });
  return { ...row, segments_status: run.status, segments_error: run.error };
}

function persona(row: PersonaRow | undefined): PersonaRow | undefined {
  if (!row) return undefined;
  const full = settle({ status: row.full_status, startedAt: row.full_started_at, error: row.full_error });
  const portrait = settle({ status: row.portrait_status, startedAt: row.portrait_started_at, error: row.portrait_error });
  return { ...row, full_status: full.status, full_error: full.error, portrait_status: portrait.status, portrait_error: portrait.error };
}

// Projects

export async function listProjects() {
  return query<Pick<ProjectRow, "id" | "name" | "region" | "development_stage" | "logo_key">>(
    "SELECT id, name, region, development_stage, logo_key FROM projects ORDER BY updated_at DESC",
  );
}

export async function getProject(id: string) {
  if (!isUuid(id)) return undefined;
  return project(await one<ProjectRow>("SELECT * FROM projects WHERE id = $1", [id]));
}

export async function createProject(input: ProjectInput): Promise<string> {
  const row = await one<{ id: string }>(
    `INSERT INTO projects (name, business_idea, region, development_stage, test_focus)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [input.name, input.business_idea, input.region, input.development_stage, input.test_focus],
  );
  return row!.id;
}

export async function updateProjectInput(id: string, input: ProjectInput) {
  await query(
    `UPDATE projects SET name = $2, business_idea = $3, region = $4, development_stage = $5,
       test_focus = $6, updated_at = now() WHERE id = $1`,
    [id, input.name, input.business_idea, input.region, input.development_stage, input.test_focus],
  );
}

/**
 * Deletes a project with everything under it (personas, interviews, panel
 * rounds cascade). Returns the bucket keys it referenced so the caller can
 * remove the files; the CTE's snapshot still sees the personas being deleted.
 */
export async function deleteProject(id: string): Promise<string[]> {
  if (!isUuid(id)) return [];
  const rows = await query<{ key: string }>(
    `WITH gone AS (DELETE FROM projects WHERE id = $1 RETURNING id, logo_key)
     SELECT logo_key AS key FROM gone WHERE logo_key IS NOT NULL
     UNION ALL
     SELECT p.portrait_key FROM personas p JOIN gone g ON g.id = p.project_id WHERE p.portrait_key IS NOT NULL`,
    [id],
  );
  return rows.map((r) => r.key);
}

/** Sets or clears the logo; returns the key it replaced, if any. */
export async function setProjectLogo(id: string, key: string | null): Promise<string | undefined> {
  if (!isUuid(id)) return undefined;
  const row = await one<{ old: string | null }>(
    `UPDATE projects p SET logo_key = $2 FROM (SELECT logo_key AS old FROM projects WHERE id = $1) o
     WHERE p.id = $1 RETURNING o.old`,
    [id, key],
  );
  return row?.old ?? undefined;
}

export async function getLogoKey(id: string) {
  if (!isUuid(id)) return undefined;
  return (await one<{ logo_key: string | null }>("SELECT logo_key FROM projects WHERE id = $1", [id]))?.logo_key ?? undefined;
}

export async function saveAnalysis(id: string, result: { analysis: ProjectAnalysis } | { error: string }, ms: number) {
  if ("analysis" in result) {
    await query(
      "UPDATE projects SET analysis = $2, analysis_error = NULL, analysis_ms = $3, updated_at = now() WHERE id = $1",
      [id, result.analysis, ms],
    );
  } else {
    await query("UPDATE projects SET analysis_error = $2, updated_at = now() WHERE id = $1", [id, result.error]);
  }
}

// Segments and personas

/** Marks a run as started; false when one is already running. */
export async function startSegmentsRun(id: string): Promise<boolean> {
  const p = await getProject(id);
  if (!p || p.segments_status === "running") return false;
  await query(
    `UPDATE projects SET segments_status = 'running', segments_error = NULL,
       segments_started_at = now(), updated_at = now() WHERE id = $1`,
    [id],
  );
  return true;
}

export async function failSegmentsRun(id: string, error: string) {
  await query("UPDATE projects SET segments_status = 'failed', segments_error = $2 WHERE id = $1", [id, error]);
}

/** Replaces the project's segments and personas (and with them, their interviews). */
export async function saveSegments(id: string, result: SegmentAnalysis) {
  const segments = [...result.segmentation_data.all_segments].sort(
    (a, b) => (b.priority_score ?? 0) - (a.priority_score ?? 0),
  );
  await query("DELETE FROM personas WHERE project_id = $1", [id]);
  for (const [i, seg] of segments.entries()) {
    const preview =
      result.preview_personas.find((p) => p.segment_id === seg.segment_id) ??
      result.preview_personas.find((p) => p.preview_name === seg.persona_name) ??
      null;
    const full =
      result.full_personas.find((p) => p.name === seg.persona_name) ??
      result.full_personas.find((p) => p.metadata?.segment_name === seg.name) ??
      null;
    await query(
      `INSERT INTO personas (project_id, rank, segment_id, segment_name, persona_name, segment_type,
         segment, preview, full_profile, full_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id, i + 1, seg.segment_id, seg.name, seg.persona_name, seg.segment_type ?? "Consumer",
        seg, preview, full, full ? "ready" : "none",
      ],
    );
  }
  await query(
    `UPDATE projects SET segments = $2, segments_status = 'ready', segments_error = NULL,
       panel_persona_ids = '{}', updated_at = now() WHERE id = $1`,
    [id, JSON.stringify(segments)],
  );
}

export async function listPersonas(projectId: string) {
  if (!isUuid(projectId)) return [];
  const rows = await query<PersonaRow>("SELECT * FROM personas WHERE project_id = $1 ORDER BY rank", [projectId]);
  return rows.map((r) => persona(r)!);
}

export async function getPersona(projectId: string, id: string) {
  if (!isUuid(projectId) || !isUuid(id)) return undefined;
  return persona(await one<PersonaRow>("SELECT * FROM personas WHERE id = $1 AND project_id = $2", [id, projectId]));
}

export async function startFullRun(personaId: string): Promise<boolean> {
  const row = await one<{ id: string }>(
    `UPDATE personas SET full_status = 'running', full_error = NULL, full_started_at = now()
     WHERE id = $1 AND (full_status <> 'running' OR full_started_at < now() - interval '6 minutes')
     RETURNING id`,
    [personaId],
  );
  return !!row;
}

export async function saveFullProfile(personaId: string, profile: Persona) {
  await query("UPDATE personas SET full_profile = $2, full_status = 'ready', full_error = NULL WHERE id = $1", [
    personaId,
    profile,
  ]);
}

export async function failFullRun(personaId: string, error: string) {
  await query("UPDATE personas SET full_status = 'failed', full_error = $2 WHERE id = $1", [personaId, error]);
}

// Portraits

/** Marks portraits as started; returns the ids that were not already running. */
export async function startPortraitRuns(projectId: string, personaIds: string[]): Promise<string[]> {
  if (!isUuid(projectId) || !personaIds.length) return [];
  const rows = await query<{ id: string }>(
    `UPDATE personas SET portrait_status = 'running', portrait_error = NULL, portrait_started_at = now()
     WHERE project_id = $1 AND id = ANY($2::uuid[])
       AND (portrait_status <> 'running' OR portrait_started_at < now() - interval '6 minutes')
     RETURNING id`,
    [projectId, personaIds.filter(isUuid)],
  );
  return rows.map((r) => r.id);
}

export async function savePortrait(personaId: string, key: string) {
  await query("UPDATE personas SET portrait_key = $2, portrait_status = 'ready', portrait_error = NULL WHERE id = $1", [personaId, key]);
}

export async function failPortrait(personaId: string, error: string) {
  await query("UPDATE personas SET portrait_status = 'failed', portrait_error = $2 WHERE id = $1", [personaId, error]);
}

export async function getPortraitKey(personaId: string) {
  if (!isUuid(personaId)) return undefined;
  return (await one<{ portrait_key: string | null }>("SELECT portrait_key FROM personas WHERE id = $1", [personaId]))?.portrait_key ?? undefined;
}

// Interviews

export interface MessageRow {
  id: string;
  role: "user" | "persona";
  content: string;
  created_at: Date;
}

export async function listMessages(personaId: string) {
  return query<MessageRow>(
    "SELECT id, role, content, created_at FROM interview_messages WHERE persona_id = $1 ORDER BY id",
    [personaId],
  );
}

export async function addMessage(personaId: string, role: MessageRow["role"], content: string) {
  return (await one<MessageRow>(
    `INSERT INTO interview_messages (persona_id, role, content) VALUES ($1, $2, $3)
     RETURNING id, role, content, created_at`,
    [personaId, role, content],
  ))!;
}

/** Personas with an interview, most recently active first. */
export async function recentInterviews(projectId: string, limit = 20) {
  if (!isUuid(projectId)) return [];
  return query<{ persona_id: string; last_at: Date; last_content: string; last_role: MessageRow["role"]; count: number }>(
    `SELECT DISTINCT ON (m.persona_id) m.persona_id, m.created_at AS last_at, m.content AS last_content,
            m.role AS last_role, count(*) OVER (PARTITION BY m.persona_id)::int AS count
     FROM interview_messages m JOIN personas p ON p.id = m.persona_id
     WHERE p.project_id = $1
     ORDER BY m.persona_id, m.id DESC`,
    [projectId],
  ).then((rows) => rows.sort((a, b) => b.last_at.getTime() - a.last_at.getTime()).slice(0, limit));
}

// Panel

export async function setPanel(projectId: string, personaIds: string[]) {
  await query("UPDATE projects SET panel_persona_ids = $2 WHERE id = $1", [projectId, personaIds.filter(isUuid)]);
}

export interface PanelRound {
  id: string;
  question: string;
  persona_ids: string[];
  answers: Record<string, { content: string | null; error: string | null }>;
}

export async function listPanelRounds(projectId: string): Promise<PanelRound[]> {
  if (!isUuid(projectId)) return [];
  const rounds = await query<{ id: string; question: string; persona_ids: string[] }>(
    "SELECT id::text, question, persona_ids FROM panel_rounds WHERE project_id = $1 ORDER BY id",
    [projectId],
  );
  const answers = await query<{ round_id: string; persona_id: string; content: string | null; error: string | null }>(
    `SELECT a.round_id::text, a.persona_id, a.content, a.error FROM panel_answers a
     JOIN panel_rounds r ON r.id = a.round_id WHERE r.project_id = $1`,
    [projectId],
  );
  return rounds.map((r) => ({
    ...r,
    answers: Object.fromEntries(
      answers.filter((a) => a.round_id === r.id).map((a) => [a.persona_id, { content: a.content, error: a.error }]),
    ),
  }));
}

export async function createPanelRound(projectId: string, question: string, personaIds: string[]) {
  return (await one<{ id: string }>(
    "INSERT INTO panel_rounds (project_id, question, persona_ids) VALUES ($1, $2, $3) RETURNING id::text",
    [projectId, question, personaIds],
  ))!.id;
}

export async function getPanelRound(projectId: string, roundId: string) {
  if (!/^\d+$/.test(roundId)) return undefined;
  return one<{ id: string; question: string; persona_ids: string[] }>(
    "SELECT id::text, question, persona_ids FROM panel_rounds WHERE id = $1 AND project_id = $2",
    [roundId, projectId],
  );
}

export async function savePanelAnswer(roundId: string, personaId: string, result: { content: string } | { error: string }) {
  await query(
    `INSERT INTO panel_answers (round_id, persona_id, content, error) VALUES ($1, $2, $3, $4)
     ON CONFLICT (round_id, persona_id) DO UPDATE SET content = EXCLUDED.content, error = EXCLUDED.error`,
    [roundId, personaId, "content" in result ? result.content : null, "error" in result ? result.error : null],
  );
}

/** Earlier panel questions this persona answered, oldest first, as chat history. */
export async function panelHistory(personaId: string, beforeRoundId: string) {
  return query<{ question: string; content: string }>(
    `SELECT r.question, a.content FROM panel_answers a JOIN panel_rounds r ON r.id = a.round_id
     WHERE a.persona_id = $1 AND a.content IS NOT NULL AND r.id < $2 ORDER BY r.id`,
    [personaId, beforeRoundId],
  );
}
