import "server-only";
import type { Complaint } from "./complaints";
import { one, query, transaction } from "./db";
import type { Persona, PreviewPersona, ProblemSeverity, ProjectAnalysis, Segment, SegmentAnalysis, SegmentType } from "./engine-types";

// Slow engine calls run after the response is sent. A pod restart kills them
// silently, so a run older than this is reported as stopped rather than left
// spinning forever: a little over twice the call's own timeout (lib/engine.ts).
const STALE_RUN_MS = 6 * 60 * 1000; // segments and personas: 300s
const STALE_SEVERITY_MS = 3 * 60 * 1000; // problem severity: 120s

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
  severity: ProblemSeverity | null;
  severity_status: RunStatus;
  severity_error: string | null;
  severity_started_at: Date | null;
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
  /** Running summary of the interview up to and including message `interview_summary_through`. */
  interview_summary: string | null;
  interview_summary_through: string | null;
  /** Complaints from the web matched to this persona; null until they're matched. */
  complaints: Complaint[] | null;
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

function settle<T extends { status: RunStatus; startedAt: Date | null; error: string | null }>(run: T, staleMs = STALE_RUN_MS): T {
  if (run.status === "running" && run.startedAt && Date.now() - run.startedAt.getTime() > staleMs) {
    return { ...run, status: "failed", error: "This run stopped before it finished. Try again." };
  }
  return run;
}

function project(row: ProjectRow | undefined): ProjectRow | undefined {
  if (!row) return undefined;
  const run = settle({ status: row.segments_status, startedAt: row.segments_started_at, error: row.segments_error });
  const severity = settle({ status: row.severity_status, startedAt: row.severity_started_at, error: row.severity_error }, STALE_SEVERITY_MS);
  return { ...row, segments_status: run.status, segments_error: run.error, severity_status: severity.status, severity_error: severity.error };
}

function persona(row: PersonaRow | undefined): PersonaRow | undefined {
  if (!row) return undefined;
  const full = settle({ status: row.full_status, startedAt: row.full_started_at, error: row.full_error });
  const portrait = settle({ status: row.portrait_status, startedAt: row.portrait_started_at, error: row.portrait_error });
  return { ...row, full_status: full.status, full_error: full.error, portrait_status: portrait.status, portrait_error: portrait.error };
}

// Projects

export async function listProjects() {
  return query<Pick<ProjectRow, "id" | "name" | "region" | "development_stage" | "logo_key" | "panel_persona_ids">>(
    "SELECT id, name, region, development_stage, logo_key, panel_persona_ids FROM projects ORDER BY updated_at DESC",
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
 * rounds, attachments cascade). Returns the bucket keys it referenced so the
 * caller can remove the files; the CTE's snapshot still sees the rows being deleted.
 */
export async function deleteProject(id: string): Promise<string[]> {
  if (!isUuid(id)) return [];
  const rows = await query<{ key: string }>(
    `WITH gone AS (DELETE FROM projects WHERE id = $1 RETURNING id, logo_key)
     SELECT logo_key AS key FROM gone WHERE logo_key IS NOT NULL
     UNION ALL
     SELECT p.portrait_key FROM personas p JOIN gone g ON g.id = p.project_id WHERE p.portrait_key IS NOT NULL
     UNION ALL
     SELECT a.key FROM attachments a JOIN gone g ON g.id = a.project_id`,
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

// Problem severity

/**
 * Starts a severity run, replacing any still going: the newest analysis is
 * the one worth scoring. Returns the run's start time, which a finishing run
 * must match to be saved, so a superseded run's result is dropped. Nothing
 * starts for a project without an analysis: there's no problem to score.
 */
export async function startSeverityRun(id: string): Promise<Date | undefined> {
  if (!isUuid(id)) return undefined;
  const row = await one<{ started: Date }>(
    // Milliseconds only, so the Date it comes back as still matches the column exactly.
    `UPDATE projects SET severity_status = 'running', severity_error = NULL,
       severity_started_at = date_trunc('milliseconds', clock_timestamp())
     WHERE id = $1 AND analysis IS NOT NULL RETURNING severity_started_at AS started`,
    [id],
  );
  return row?.started;
}

/**
 * Saves the score unless a newer run replaced this one; false when it did.
 * Complaints matched from the old score go with it, so a persona never
 * speaks from quotes the project no longer has, even if the new match fails.
 */
export async function saveSeverity(id: string, started: Date, severity: ProblemSeverity): Promise<boolean> {
  const row = await one<{ saved: number }>(
    `WITH saved AS (
       UPDATE projects SET severity = $3, severity_status = 'ready', severity_error = NULL
       WHERE id = $1 AND severity_started_at = $2 RETURNING id
     ), cleared AS (
       UPDATE personas SET complaints = NULL WHERE project_id IN (SELECT id FROM saved)
     )
     SELECT count(*)::int AS saved FROM saved`,
    [id, started, severity],
  );
  return !!row?.saved;
}

/** Marks the run failed; the last good score, if any, stays to be shown. */
export async function failSeverityRun(id: string, started: Date, error: string) {
  await query(
    "UPDATE projects SET severity_status = 'failed', severity_error = $3 WHERE id = $1 AND severity_started_at = $2",
    [id, started, error],
  );
}

// Segments and personas

/** Marks a run as started; false when one is already running (or the project is gone). */
export async function startSegmentsRun(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const row = await one<{ id: string }>(
    `UPDATE projects SET segments_status = 'running', segments_error = NULL,
       segments_started_at = now(), updated_at = now()
     WHERE id = $1 AND (segments_status <> 'running' OR segments_started_at < now() - interval '6 minutes')
     RETURNING id`,
    [id],
  );
  return !!row;
}

export async function failSegmentsRun(id: string, error: string) {
  await query("UPDATE projects SET segments_status = 'failed', segments_error = $2 WHERE id = $1", [id, error]);
}

/**
 * Replaces the project's segments and personas (and with them, their interviews)
 * in one transaction, so a bad row leaves the old set intact. Returns the old
 * personas' portraits and interview images for the caller to delete from the bucket.
 */
export async function saveSegments(id: string, result: SegmentAnalysis): Promise<string[]> {
  // One persona per segment id: a duplicate or missing id would break the unique key mid-replace.
  const byId = new Map(result.segmentation_data.all_segments.filter((s) => s.segment_id != null).map((s) => [String(s.segment_id), s]));
  const segments = [...byId.values()].sort((a, b) => (b.priority_score ?? 0) - (a.priority_score ?? 0));
  if (!segments.length) throw new Error("No usable segments came back");
  return transaction(async (q) => {
    const images = await q<{ key: string }>(
      `DELETE FROM attachments a USING interview_messages m, personas p
       WHERE a.message_id = m.id AND m.persona_id = p.id AND p.project_id = $1 RETURNING a.key`,
      [id],
    );
    const old = await q<{ portrait_key: string | null }>("DELETE FROM personas WHERE project_id = $1 RETURNING portrait_key", [id]);
    for (const [i, seg] of segments.entries()) {
      const preview =
        result.preview_personas.find((p) => p.segment_id === seg.segment_id) ??
        result.preview_personas.find((p) => p.preview_name === seg.persona_name) ??
        null;
      const full =
        result.full_personas.find((p) => p.name === seg.persona_name) ??
        result.full_personas.find((p) => p.metadata?.segment_name === seg.name) ??
        null;
      await q(
        `INSERT INTO personas (project_id, rank, segment_id, segment_name, persona_name, segment_type,
           segment, preview, full_profile, full_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          // The engine types the preview, not the segment.
          id, i + 1, seg.segment_id, seg.name, seg.persona_name, seg.segment_type ?? preview?.segment_type ?? "Consumer",
          seg, preview, full, full ? "ready" : "none",
        ],
      );
    }
    await q(
      `UPDATE projects SET segments = $2, segments_status = 'ready', segments_error = NULL,
         panel_persona_ids = '{}', updated_at = now() WHERE id = $1`,
      [id, JSON.stringify(segments)],
    );
    return [...old.flatMap((r) => (r.portrait_key ? [r.portrait_key] : [])), ...images.map((r) => r.key)];
  });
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

/**
 * Claims a match for a project with a score and personas never matched to it
 * (scored before matching existed, or the last match failed), or with a quote
 * two personas share (matched when a quote went to everyone it fit). False
 * when there's nothing to match, or a match started in the last few minutes.
 */
export async function claimComplaintsMatch(projectId: string): Promise<boolean> {
  if (!isUuid(projectId)) return false;
  const row = await one<{ id: string }>(
    `UPDATE projects SET complaints_started_at = now()
     WHERE id = $1 AND severity IS NOT NULL
       AND (EXISTS (SELECT 1 FROM personas WHERE project_id = $1 AND complaints IS NULL)
         OR EXISTS (SELECT 1 FROM personas p, jsonb_array_elements(p.complaints) c
                    WHERE p.project_id = $1 GROUP BY c->>'quote' HAVING count(*) > 1))
       AND (complaints_started_at IS NULL OR complaints_started_at < now() - interval '3 minutes')
     RETURNING id`,
    [projectId],
  );
  return !!row;
}

/**
 * Stores matched complaints, but only while the severity they came from is
 * still the project's: a run overtaken by a newer score writes nothing, and
 * personas replaced since are gone, so they can't be written either.
 */
export async function saveComplaints(projectId: string, severity: ProblemSeverity, byPersona: { id: string; complaints: Complaint[] }[]) {
  await query(
    `UPDATE personas p SET complaints = v.complaints
     FROM projects pr, jsonb_to_recordset($3::jsonb) AS v(id uuid, complaints jsonb)
     WHERE p.id = v.id AND p.project_id = $1 AND pr.id = $1 AND pr.severity = $2::jsonb`,
    [projectId, JSON.stringify(severity), JSON.stringify(byPersona)],
  );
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

// Attachments

/** An image in the bucket, with the key the browser never sees. */
export interface AttachmentRow {
  id: string;
  key: string;
  content_type: string;
  width: number;
  height: number;
}

/** What the browser gets: served by app/api/attachments. */
export interface ImageView {
  id: string;
  url: string;
  width: number;
  height: number;
}

export const imageView = (a: AttachmentRow): ImageView => ({ id: a.id, url: `/api/attachments/${a.id}`, width: a.width, height: a.height });

/** A message's or round's images in the order they were attached, as a json column. */
const attached = (column: "message_id" | "panel_round_id", owner: string) =>
  `coalesce((SELECT json_agg(json_build_object('id', a.id, 'key', a.key, 'content_type', a.content_type, 'width', a.width, 'height', a.height)
     ORDER BY a.position) FROM attachments a WHERE a.${column} = ${owner}), '[]')`;

export async function addAttachment(projectId: string, a: Omit<AttachmentRow, "id">) {
  return (await one<AttachmentRow>(
    `INSERT INTO attachments (project_id, key, content_type, width, height) VALUES ($1, $2, $3, $4, $5)
     RETURNING id, key, content_type, width, height`,
    [projectId, a.key, a.content_type, a.width, a.height],
  ))!;
}

/** The project's images that nothing has claimed yet, in the order asked for; any other id is left out. */
export async function unclaimedAttachments(projectId: string, ids: string[]): Promise<AttachmentRow[]> {
  const wanted = [...new Set(ids.filter(isUuid))];
  if (!isUuid(projectId) || !wanted.length) return [];
  const rows = await query<AttachmentRow>(
    `SELECT id, key, content_type, width, height FROM attachments
     WHERE project_id = $1 AND id = ANY($2::uuid[]) AND message_id IS NULL AND panel_round_id IS NULL`,
    [projectId, wanted],
  );
  return wanted.flatMap((id) => rows.filter((r) => r.id === id));
}

export async function getAttachment(id: string) {
  if (!isUuid(id)) return undefined;
  return one<AttachmentRow>("SELECT id, key, content_type, width, height FROM attachments WHERE id = $1", [id]);
}

/** Drops images picked a day ago and never sent; returns their keys for the bucket. */
export async function deleteAbandonedAttachments() {
  const rows = await query<{ key: string }>(
    `DELETE FROM attachments WHERE message_id IS NULL AND panel_round_id IS NULL
       AND created_at < now() - interval '1 day' RETURNING key`,
  );
  return rows.map((r) => r.key);
}

/** Hands unclaimed images to what they were sent with, keeping their order. */
async function claim(q: typeof query, column: "message_id" | "panel_round_id", owner: string, ids: string[]) {
  if (!ids.length) return;
  const rows = await q(
    `UPDATE attachments SET ${column} = $1, position = array_position($2::uuid[], id)
     WHERE id = ANY($2::uuid[]) AND message_id IS NULL AND panel_round_id IS NULL RETURNING id`,
    [owner, ids],
  );
  // Another tab sent the same images first; roll back rather than store a message missing what it showed.
  if (rows.length !== ids.length) throw new Error("attachments already claimed");
}

// Interviews

export interface MessageRow {
  id: string;
  role: "user" | "persona";
  content: string;
  attachments: AttachmentRow[];
  /** The complaints from the web a persona's reply retold; null when none. */
  sources: Complaint[] | null;
  created_at: Date;
}

/** A message as the chat shows it. */
export interface MessageView {
  id: string;
  role: MessageRow["role"];
  content: string;
  images: ImageView[];
  sources: Complaint[];
}

export const messageView = (m: MessageRow): MessageView => ({ id: m.id, role: m.role, content: m.content, images: m.attachments.map(imageView), sources: m.sources ?? [] });

/** No sources is null in the database, not an empty list. */
const stored = (sources: Complaint[]) => (sources.length ? JSON.stringify(sources) : null);

export async function listMessages(personaId: string) {
  return query<MessageRow>(
    `SELECT m.id, m.role, m.content, ${attached("message_id", "m.id")} AS attachments, m.sources, m.created_at
     FROM interview_messages m WHERE m.persona_id = $1 ORDER BY m.id`,
    [personaId],
  );
}

/** Stores a message with the images sent along with it (already checked to be unclaimed). */
export async function addMessage(personaId: string, role: MessageRow["role"], content: string, attachments: AttachmentRow[] = [], sources: Complaint[] = []) {
  return transaction(async (q) => {
    const [row] = await q<Omit<MessageRow, "attachments">>(
      `INSERT INTO interview_messages (persona_id, role, content, sources) VALUES ($1, $2, $3, $4)
       RETURNING id, role, content, sources, created_at`,
      [personaId, role, content, stored(sources)],
    );
    await claim(q, "message_id", row.id, attachments.map((a) => a.id));
    return { ...row, attachments };
  });
}

/** Stores a newer summary; an older one finishing late never overwrites it. */
export async function saveInterviewSummary(personaId: string, summary: string, throughId: string) {
  await query(
    `UPDATE personas SET interview_summary = $2, interview_summary_through = $3
     WHERE id = $1 AND coalesce(interview_summary_through, 0) < $3`,
    [personaId, summary, throughId],
  );
}

/** Personas with an interview, most recently active first. */
export async function recentInterviews(projectId: string, limit = 20) {
  if (!isUuid(projectId)) return [];
  // Each persona's latest message straight off the (persona_id, id) index, not the whole transcript.
  return query<{ persona_id: string; last_at: Date; last_content: string; last_role: MessageRow["role"]; last_images: number; count: number }>(
    `SELECT p.id AS persona_id, m.created_at AS last_at, m.content AS last_content, m.role AS last_role,
            (SELECT count(*)::int FROM attachments a WHERE a.message_id = m.id) AS last_images,
            (SELECT count(*)::int FROM interview_messages c WHERE c.persona_id = p.id) AS count
     FROM personas p
     JOIN LATERAL (SELECT id, created_at, content, role FROM interview_messages
                   WHERE persona_id = p.id ORDER BY id DESC LIMIT 1) m ON true
     WHERE p.project_id = $1
     ORDER BY m.created_at DESC LIMIT $2`,
    [projectId, limit],
  );
}

// Panel

export async function setPanel(projectId: string, personaIds: string[]) {
  await query("UPDATE projects SET panel_persona_ids = $2 WHERE id = $1", [projectId, personaIds.filter(isUuid)]);
}

export interface PanelRound {
  id: string;
  question: string;
  images: ImageView[];
  persona_ids: string[];
  answers: Record<string, { content: string | null; error: string | null; sources?: Complaint[] | null }>;
}

export async function listPanelRounds(projectId: string): Promise<PanelRound[]> {
  if (!isUuid(projectId)) return [];
  const rounds = await query<{ id: string; question: string; attachments: AttachmentRow[]; persona_ids: string[] }>(
    `SELECT r.id::text, r.question, ${attached("panel_round_id", "r.id")} AS attachments, r.persona_ids
     FROM panel_rounds r WHERE r.project_id = $1 ORDER BY r.id`,
    [projectId],
  );
  const answers = await query<{ round_id: string; persona_id: string; content: string | null; error: string | null; sources: Complaint[] | null }>(
    `SELECT a.round_id::text, a.persona_id, a.content, a.error, a.sources FROM panel_answers a
     JOIN panel_rounds r ON r.id = a.round_id WHERE r.project_id = $1`,
    [projectId],
  );
  return rounds.map((r) => ({
    id: r.id,
    question: r.question,
    images: r.attachments.map(imageView),
    persona_ids: r.persona_ids,
    answers: Object.fromEntries(
      answers.filter((a) => a.round_id === r.id).map((a) => [a.persona_id, { content: a.content, error: a.error, sources: a.sources }]),
    ),
  }));
}

/** Opens a round with the images it asks about (already checked to be unclaimed). */
export async function createPanelRound(projectId: string, question: string, personaIds: string[], attachments: AttachmentRow[] = []) {
  return transaction(async (q) => {
    const [row] = await q<{ id: string }>(
      "INSERT INTO panel_rounds (project_id, question, persona_ids) VALUES ($1, $2, $3) RETURNING id::text",
      [projectId, question, personaIds],
    );
    await claim(q, "panel_round_id", row.id, attachments.map((a) => a.id));
    return row.id;
  });
}

export async function getPanelRound(projectId: string, roundId: string) {
  if (!/^\d+$/.test(roundId)) return undefined;
  return one<{ id: string; question: string; attachments: AttachmentRow[]; persona_ids: string[]; points_status: string }>(
    `SELECT r.id::text, r.question, ${attached("panel_round_id", "r.id")} AS attachments, r.persona_ids, r.points_status
     FROM panel_rounds r WHERE r.id = $1 AND r.project_id = $2`,
    [roundId, projectId],
  );
}

export async function savePanelAnswer(roundId: string, personaId: string, result: { content: string; sources: Complaint[] } | { error: string }) {
  await query(
    `INSERT INTO panel_answers (round_id, persona_id, content, error, sources) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (round_id, persona_id) DO UPDATE SET content = EXCLUDED.content, error = EXCLUDED.error, sources = EXCLUDED.sources`,
    [roundId, personaId, "content" in result ? result.content : null, "error" in result ? result.error : null, "content" in result ? stored(result.sources) : null],
  );
}

/** Claims a round for action-point extraction once every member has answered or failed. */
export async function claimPanelRoundPoints(roundId: string): Promise<boolean> {
  const row = await one<{ id: string }>(
    `UPDATE panel_rounds r SET points_status = 'running'
     WHERE r.id = $1 AND r.points_status = 'none'
       AND (SELECT count(*) FROM panel_answers a WHERE a.round_id = r.id) >= cardinality(r.persona_ids)
     RETURNING r.id::text`,
    [roundId],
  );
  return !!row;
}

export async function finishPanelRoundPoints(roundId: string, status: "ready" | "failed") {
  await query("UPDATE panel_rounds SET points_status = $2 WHERE id = $1", [roundId, status]);
}

/** A round's answers, or just one persona's. */
export async function panelRoundAnswers(roundId: string, personaId?: string) {
  return query<{ persona_id: string; content: string }>(
    "SELECT persona_id, content FROM panel_answers WHERE round_id = $1 AND content IS NOT NULL AND ($2::uuid IS NULL OR persona_id = $2)",
    [roundId, personaId ?? null],
  );
}

/** Earlier panel questions this persona answered, oldest first, as chat history. */
export async function panelHistory(personaId: string, beforeRoundId: string) {
  return query<{ question: string; images: number; content: string }>(
    `SELECT r.question, (SELECT count(*)::int FROM attachments i WHERE i.panel_round_id = r.id) AS images, a.content
     FROM panel_answers a JOIN panel_rounds r ON r.id = a.round_id
     WHERE a.persona_id = $1 AND a.content IS NOT NULL AND r.id < $2 ORDER BY r.id`,
    [personaId, beforeRoundId],
  );
}

// Model usage

export interface Usage {
  input_tokens: number;
  cached_tokens: number;
  output_tokens: number;
  reasoning_tokens: number;
}

export async function logUsage(projectId: string, kind: string, model: string, u: Usage) {
  await query(
    `INSERT INTO ai_usage (project_id, kind, model, input_tokens, cached_tokens, output_tokens, reasoning_tokens)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [projectId, kind, model, u.input_tokens, u.cached_tokens, u.output_tokens, u.reasoning_tokens],
  );
}

// Action points

export type ActionPointStatus = "open" | "done" | "dismissed";

export interface ActionPointRow {
  id: string;
  title: string;
  detail: string;
  category: string;
  impact: 1 | 2 | 3;
  status: ActionPointStatus;
  updated_at: Date;
  /** persona_id is null once the persona is gone (segments regenerated); persona_name stays. */
  evidence: { persona_id: string | null; persona_name: string; quote: string; message_id: string | null; panel_round_id: string | null; created_at: string }[];
}

/** Every point with its quotes, most impactful and best supported first. */
export async function listActionPoints(projectId: string) {
  if (!isUuid(projectId)) return [];
  return query<ActionPointRow>(
    `SELECT a.id::text, a.title, a.detail, a.category, a.impact, a.status, a.updated_at,
            coalesce(json_agg(json_build_object('persona_id', e.persona_id, 'persona_name', e.persona_name, 'quote', e.quote,
              'message_id', e.message_id::text, 'panel_round_id', e.panel_round_id::text, 'created_at', e.created_at)
              ORDER BY e.id) FILTER (WHERE e.id IS NOT NULL), '[]') AS evidence
     FROM action_points a LEFT JOIN action_point_evidence e ON e.action_point_id = a.id
     WHERE a.project_id = $1
     GROUP BY a.id
     ORDER BY a.impact DESC, count(e.id) DESC, a.updated_at DESC`,
    [projectId],
  );
}

/** The open points, as the extractor sees them when deciding what is new. */
export async function openActionPoints(projectId: string) {
  return query<{ id: string; title: string; impact: number }>(
    "SELECT id::text, title, impact FROM action_points WHERE project_id = $1 AND status = 'open' ORDER BY id",
    [projectId],
  );
}

export async function countOpenActionPoints(projectId: string) {
  if (!isUuid(projectId)) return 0;
  return (await one<{ n: number }>("SELECT count(*)::int AS n FROM action_points WHERE project_id = $1 AND status = 'open'", [projectId]))!.n;
}

export interface Evidence {
  personaId: string;
  personaName: string;
  quote: string;
  messageId?: string;
  panelRoundId?: string;
}

export async function addActionPoint(projectId: string, p: { title: string; detail: string; category: string; impact: number }, e: Evidence) {
  const row = await one<{ id: string }>(
    "INSERT INTO action_points (project_id, title, detail, category, impact) VALUES ($1, $2, $3, $4, $5) RETURNING id::text",
    [projectId, p.title, p.detail, p.category, p.impact],
  );
  await addEvidence(row!.id, e);
}

/** Backs an existing open point with a new quote; its impact only ever goes up. */
export async function reinforceActionPoint(projectId: string, id: string, impact: number, e: Evidence): Promise<boolean> {
  const row = await one<{ id: string }>(
    `UPDATE action_points SET impact = GREATEST(impact, $3), updated_at = now()
     WHERE id = $2 AND project_id = $1 AND status = 'open' RETURNING id::text`,
    [projectId, id, impact],
  );
  if (row) await addEvidence(row.id, e);
  return !!row;
}

async function addEvidence(pointId: string, e: Evidence) {
  await query(
    "INSERT INTO action_point_evidence (action_point_id, persona_id, persona_name, quote, message_id, panel_round_id) VALUES ($1, $2, $3, $4, $5, $6)",
    [pointId, e.personaId, e.personaName, e.quote, e.messageId ?? null, e.panelRoundId ?? null],
  );
}

export async function setActionPointStatus(projectId: string, id: string, status: ActionPointStatus) {
  if (!isUuid(projectId) || !/^\d+$/.test(id)) return;
  await query("UPDATE action_points SET status = $3, updated_at = now() WHERE id = $2 AND project_id = $1", [projectId, id, status]);
}
