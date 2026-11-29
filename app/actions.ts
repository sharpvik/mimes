"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import * as data from "@/lib/data";
import { pointsFromInterview, pointsFromPanel } from "@/lib/action-points";
import { deleteAbandonedAttachments, MAX_IMAGES, saveAttachment } from "@/lib/attachments";
import { analyzeProject, EngineError } from "@/lib/engine";
import { readLogo, removeLogo, saveLogo } from "@/lib/logos";
import { matchMissingComplaints } from "@/lib/complaint-runs";
import type { Complaint } from "@/lib/complaints";
import { ChatError, compactInterview, interviewOpener, interviewReply, panelReply } from "@/lib/interviews";
import { portraitsEnabled, runPortraits } from "@/lib/portraits";
import { runFullProfile, runSegments, runSeverity } from "@/lib/runs";
import { deleteFile } from "@/lib/storage";

export type FormState = {
  error?: string;
  fields?: Partial<Record<keyof data.ProjectInput | "logo", string>>;
  /** What was submitted, so the form can show it again after a rejected submit. */
  values?: data.ProjectInput;
};

const MAX_MESSAGE = 2000;

const engineMessage = (e: unknown) => (e instanceof EngineError ? e.message : "Something went wrong. Try again.");

function readProjectForm(form: FormData): { input?: data.ProjectInput; state?: FormState } {
  const input: data.ProjectInput = {
    name: String(form.get("name") ?? "").trim(),
    business_idea: String(form.get("business_idea") ?? "").trim(),
    region: String(form.get("region") ?? "").trim(),
    development_stage: String(form.get("development_stage") ?? "idea"),
    test_focus: form.getAll("test_focus").map(String),
  };
  const fields: FormState["fields"] = {};
  if (!input.name) fields.name = "Give it a name.";
  if (input.name.length > 80) fields.name = "Keep it under 80 characters.";
  if (input.business_idea.length < 20) fields.business_idea = "A sentence or two, please. We need something to read.";
  if (input.business_idea.length > 600) fields.business_idea = "Keep it under 600 characters.";
  if (!input.region) fields.region = "Where are your customers?";
  if (!["idea", "mvp", "launched"].includes(input.development_stage)) input.development_stage = "idea";
  return Object.keys(fields).length ? { state: { fields, values: input } } : { input };
}

async function analyze(projectId: string, input: data.ProjectInput, rescore = true) {
  const t0 = Date.now();
  try {
    const analysis = await analyzeProject({
      name: input.name,
      business_idea: input.business_idea,
      region: input.region,
      development_stage: input.development_stage,
    });
    await data.saveAnalysis(projectId, { analysis }, Date.now() - t0);
  } catch (e) {
    await data.saveAnalysis(projectId, { error: engineMessage(e) }, Date.now() - t0);
    return;
  }
  // A fresh reading of the problem gets a fresh severity score, in the background.
  if (rescore) await startSeverity(projectId);
}

async function startSeverity(projectId: string) {
  const started = await data.startSeverityRun(projectId);
  if (started) after(() => runSeverity(projectId, started));
}

/** Scores the problem again, e.g. after a failed run. Does nothing for a project not analyzed yet. */
export async function checkSeverityAction(projectId: string) {
  await startSeverity(projectId);
  refresh();
}

export async function createProjectAction(_: FormState, form: FormData): Promise<FormState> {
  const { input, state } = readProjectForm(form);
  if (!input) return state!;
  const logo = await readLogo(form);
  if (logo.error) return { fields: { logo: logo.error }, values: input };
  const id = await data.createProject(input);
  // The project exists from here on: a failed logo upload must not send the founder back to create it twice.
  await Promise.all([
    saveLogo(id, logo).catch((e) => console.error("logo upload failed", id, e)),
    analyze(id, input),
  ]);
  redirect(`/projects/${id}`);
}

export async function reanalyzeProjectAction(projectId: string, _: FormState, form: FormData): Promise<FormState> {
  const { input, state } = readProjectForm(form);
  if (!input) return state!;
  const before = await data.getProject(projectId);
  if (!before) return { error: "That project no longer exists.", values: input };
  await data.updateProjectInput(projectId, input);
  // The crawl is paid and slow: a new region, stage or focus doesn't change the problem it scores.
  const rescore = !before.severity || before.severity_status === "failed" || before.name !== input.name || before.business_idea !== input.business_idea;
  await analyze(projectId, input, rescore);
  refresh();
  return {};
}

export async function uploadLogoAction(projectId: string, form: FormData): Promise<{ error?: string }> {
  if (!(await data.getProject(projectId))) return { error: "That project no longer exists." };
  const logo = await readLogo(form);
  if (logo.error) return { error: logo.error };
  await saveLogo(projectId, logo);
  refresh();
  return {};
}

export async function removeLogoAction(projectId: string) {
  await removeLogo(projectId);
  refresh();
}

export async function deleteProjectAction(projectId: string) {
  const files = await data.deleteProject(projectId);
  if (files.length) after(() => Promise.all(files.map(deleteFile)));
  // On to the most recently touched project left, or to making a new one.
  const [next] = await data.listProjects();
  redirect(next ? `/projects/${next.id}` : "/projects/new");
}

export async function findSegmentsAction(projectId: string) {
  if (await data.startSegmentsRun(projectId)) after(() => runSegments(projectId));
  redirect(`/projects/${projectId}/segments`);
}

export async function writeFullProfileAction(projectId: string, personaId: string) {
  if (!(await data.getPersona(projectId, personaId))) return;
  if (await data.startFullRun(personaId)) after(() => runFullProfile(projectId, personaId));
  refresh();
}

/** Paints a portrait for one persona, or for every persona still without one. */
export async function generatePortraitsAction(projectId: string, personaId?: string) {
  if (!portraitsEnabled()) return;
  const personas = await data.listPersonas(projectId);
  const wanted = personaId
    ? personas.filter((p) => p.id === personaId)
    : personas.filter((p) => !p.portrait_key && p.portrait_status !== "running");
  const ids = await data.startPortraitRuns(projectId, wanted.map((p) => p.id));
  if (ids.length) after(() => runPortraits(projectId, ids));
  refresh();
}

// Images

/** Stores one picked image ahead of the message it'll go with. */
export async function uploadImageAction(projectId: string, form: FormData): Promise<{ image?: data.ImageView; error?: string }> {
  if (!(await data.getProject(projectId))) return { error: "That project no longer exists." };
  try {
    const res = await saveAttachment(projectId, form);
    if (res.image) after(deleteAbandonedAttachments);
    return res;
  } catch (e) {
    console.error("image upload failed", projectId, e);
    return { error: "We couldn't upload that image. Try again." };
  }
}

/** The images picked for a message, checked to be this project's and not sent with anything yet. */
async function pickedImages(projectId: string, sent: unknown): Promise<{ images?: data.AttachmentRow[]; error?: string }> {
  const ids = Array.isArray(sent) ? sent.filter((x): x is string => typeof x === "string") : [];
  if (!ids.length) return { images: [] };
  if (ids.length > MAX_IMAGES) return { error: `Attach up to ${MAX_IMAGES} images at a time.` };
  const images = await data.unclaimedAttachments(projectId, ids);
  if (images.length !== new Set(ids).size) return { error: "Some of those images are gone. Attach them again." };
  return { images };
}

// Interviews

export type ChatMessageView = { id: string; role: data.MessageRow["role"]; content: string; images: data.ImageView[]; sources: Complaint[] };
export type ChatResult = { messages?: ChatMessageView[]; error?: string };

const chatMessage = (e: unknown) => (e instanceof ChatError ? e.message : "Something went wrong. Try again.");

const messageView = (m: data.MessageRow): ChatMessageView => ({ id: m.id, role: m.role, content: m.content, images: m.attachments.map(data.imageView), sources: m.sources ?? [] });

/** The persona's opening line, once, for an interview with no messages yet. */
export async function startInterviewAction(projectId: string, personaId: string): Promise<ChatResult> {
  await matchMissingComplaints(projectId);
  if ((await data.listMessages(personaId)).length) return { messages: [] };
  try {
    const reply = await interviewOpener(projectId, personaId);
    return { messages: [messageView(await data.addMessage(personaId, "persona", reply))] };
  } catch (e) {
    return { error: chatMessage(e) };
  }
}

/** Sends one question and any images. Both turns are stored only once the reply arrives, so a failure leaves no orphan. */
export async function sendInterviewMessageAction(projectId: string, personaId: string, text: string, imageIds: string[] = []): Promise<ChatResult> {
  const message = text.trim().slice(0, MAX_MESSAGE);
  const { images, error } = await pickedImages(projectId, imageIds);
  if (!images) return { error };
  if (!message && !images.length) return { error: "Type a question first." };
  try {
    const reply = await interviewReply(projectId, personaId, message, images);
    const asked = await data.addMessage(personaId, "user", message, images);
    const answered = await data.addMessage(personaId, "persona", reply.text, [], reply.sources);
    after(async () => {
      await pointsFromInterview(projectId, personaId, message, images, reply.text, answered.id);
      await compactInterview(projectId, personaId);
    });
    return { messages: [messageView(asked), messageView(answered)] };
  } catch (e) {
    return { error: chatMessage(e) };
  }
}

// Panel

export async function setPanelMemberAction(projectId: string, personaId: string, on: boolean) {
  const p = await data.getProject(projectId);
  if (!p) return;
  const ids = new Set(p.panel_persona_ids);
  if (on) ids.add(personaId);
  else ids.delete(personaId);
  await data.setPanel(projectId, [...ids]);
  refresh();
}

export async function askPanelAction(projectId: string, question: string, imageIds: string[] = []): Promise<{ roundId?: string; personaIds?: string[]; images?: data.ImageView[]; error?: string }> {
  await matchMissingComplaints(projectId);
  const q = question.trim().slice(0, MAX_MESSAGE);
  const { images, error } = await pickedImages(projectId, imageIds);
  if (!images) return { error };
  if (!q && !images.length) return { error: "Type a question first." };
  const p = await data.getProject(projectId);
  if (!p) return { error: "That project no longer exists." };
  const personas = await data.listPersonas(projectId);
  const ids = p.panel_persona_ids.filter((id) => personas.some((x) => x.id === id));
  if (!ids.length) return { error: "Add a few personas to the panel first." };
  try {
    return { roundId: await data.createPanelRound(projectId, q, ids, images), personaIds: ids, images: images.map(data.imageView) };
  } catch (e) {
    console.error("panel round failed", projectId, e);
    return { error: "Something went wrong. Try again." };
  }
}

export async function answerPanelAction(
  projectId: string,
  roundId: string,
  personaId: string,
): Promise<{ content?: string; sources?: Complaint[]; error?: string }> {
  const round = await data.getPanelRound(projectId, roundId);
  if (!round || !round.persona_ids.includes(personaId)) return { error: "That question no longer exists." };
  let result: { content: string; sources: Complaint[] } | { error: string };
  try {
    const reply = await panelReply(projectId, personaId, round);
    result = { content: reply.text, sources: reply.sources };
  } catch (e) {
    result = { error: chatMessage(e) };
  }
  await data.savePanelAnswer(roundId, personaId, result);
  if (round.points_status !== "none") {
    // The round was already read without this answer (it had failed); read the retry on its own.
    if ("content" in result) after(() => pointsFromPanel(projectId, round, personaId));
  } else if (await data.claimPanelRoundPoints(roundId)) {
    // The last answer in (or failure) hands the whole round to the action-point reader.
    after(() => pointsFromPanel(projectId, round));
  }
  return result;
}

// Action points

export async function setActionPointStatusAction(projectId: string, id: string, status: data.ActionPointStatus) {
  if (!["open", "done", "dismissed"].includes(status)) return;
  await data.setActionPointStatus(projectId, id, status);
  refresh();
}
