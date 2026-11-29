import "server-only";
import { assignComplaints } from "./complaint-runs";
import * as data from "./data";
import { analyzeSegments, EngineError, enhanceProblemSeverity } from "./engine";
import { portraitsEnabled, runPortraits } from "./portraits";
import { deleteFile } from "./storage";

// The slow engine calls (20s – 3min). Callers start them with after(), so
// they finish after the response; the page polls the status columns meanwhile.

const message = (e: unknown) =>
  e instanceof EngineError ? e.message : "Something went wrong on our side. Try again.";

export async function runSegments(projectId: string) {
  try {
    const p = await data.getProject(projectId);
    if (!p) return;
    const result = await analyzeSegments({
      business_idea: p.business_idea,
      project_name: p.name,
      region: p.region,
      max_full_personas: 3,
    });
    if (!result.segmentation_data?.all_segments?.length) throw new EngineError("No segments came back");
    const oldPortraits = await data.saveSegments(projectId, result);
    await Promise.all(oldPortraits.map(deleteFile));
  } catch (e) {
    console.error("segments run failed", projectId, e);
    await data.failSegmentsRun(projectId, message(e));
    return;
  }
  // New personas get their portraits and the project's complaints straight away.
  await Promise.all([portraits(projectId), assignComplaints(projectId)]);
}

async function portraits(projectId: string) {
  if (!portraitsEnabled()) return;
  const ids = (await data.listPersonas(projectId)).map((p) => p.id);
  await runPortraits(projectId, await data.startPortraitRuns(projectId, ids));
}

/** Scores how severe the problem is from complaints the engine finds online. Needs the analysis's problem statement. */
export async function runSeverity(projectId: string, started: Date) {
  try {
    const p = await data.getProject(projectId);
    if (!p) return;
    if (!p.analysis) throw new EngineError("Analyze the idea first.");
    const severity = await enhanceProblemSeverity({
      problem: p.analysis.problemStatement || p.business_idea,
      solution: p.analysis.solution,
      projectName: p.name,
    });
    // A newer run replaced this one: it does the matching.
    if (!(await data.saveSeverity(projectId, started, severity))) return;
  } catch (e) {
    console.error("severity run failed", projectId, e);
    await data.failSeverityRun(projectId, started, message(e));
    return;
  }
  // New complaints go to the personas the project already has.
  await assignComplaints(projectId);
}

export async function runFullProfile(projectId: string, personaId: string) {
  try {
    const [p, personas] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId)]);
    const target = personas.find((x) => x.id === personaId);
    if (!p || !target) return;
    const result = await analyzeSegments({
      business_idea: p.business_idea,
      project_name: p.name,
      region: p.region,
      max_full_personas: 1,
      existing_segments_count: personas.length,
      segment_overrides: personas.map((x) => x.segment),
      stored_segment_names: personas.map((x) => x.segment_name),
      pending_segment_names: [target.segment_name],
      existing_personas: personas
        .filter((x) => x.full_profile)
        .map((x) => ({ name: x.full_profile!.name, segment_type: x.segment_type })),
    });
    const profile =
      result.full_personas.find((x) => x.name === target.persona_name) ??
      result.full_personas.find((x) => x.metadata?.segment_name === target.segment_name) ??
      result.full_personas[0];
    if (!profile) throw new EngineError("No profile came back");
    await data.saveFullProfile(personaId, profile);
  } catch (e) {
    console.error("full profile run failed", personaId, e);
    await data.failFullRun(personaId, message(e));
    return;
  }
  // The full profile says far more about whose complaints these are than the sketch did.
  await assignComplaints(projectId);
}
