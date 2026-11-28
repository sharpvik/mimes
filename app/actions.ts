"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import * as data from "@/lib/data";
import { analyzeProject, chat, EngineError } from "@/lib/engine";
import type { ChatTurn } from "@/lib/engine-types";
import { readLogo, removeLogo, saveLogo } from "@/lib/logos";
import { chatPersona, chatProject, otherPersonas } from "@/lib/persona";
import { portraitsEnabled, runPortraits } from "@/lib/portraits";
import { runFullProfile, runSegments } from "@/lib/runs";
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

async function analyze(projectId: string, input: data.ProjectInput) {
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
  }
}

export async function createProjectAction(_: FormState, form: FormData): Promise<FormState> {
  const { input, state } = readProjectForm(form);
  if (!input) return state!;
  const logo = await readLogo(form);
  if (logo.error) return { fields: { logo: logo.error }, values: input };
  const id = await data.createProject(input);
  await Promise.all([saveLogo(id, logo), analyze(id, input)]);
  redirect(`/projects/${id}`);
}

export async function reanalyzeProjectAction(projectId: string, _: FormState, form: FormData): Promise<FormState> {
  const { input, state } = readProjectForm(form);
  if (!input) return state!;
  if (!(await data.getProject(projectId))) return { error: "That project no longer exists.", values: input };
  await data.updateProjectInput(projectId, input);
  await analyze(projectId, input);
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

// Interviews

export type ChatResult = { messages?: data.MessageRow[]; error?: string };

async function interviewContext(projectId: string, personaId: string) {
  const [project, personas] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId)]);
  const persona = personas.find((p) => p.id === personaId);
  if (!project || !persona) return undefined;
  return {
    persona: chatPersona(persona),
    project: chatProject(project),
    otherPersonas: otherPersonas(personas, personaId),
  };
}

/** The persona's opening line, once, for an interview with no messages yet. */
export async function startInterviewAction(projectId: string, personaId: string): Promise<ChatResult> {
  const ctx = await interviewContext(projectId, personaId);
  if (!ctx) return { error: "That persona no longer exists." };
  if ((await data.listMessages(personaId)).length) return { messages: [] };
  try {
    const reply = await chat({ ...ctx, history: [], isStart: true });
    return { messages: [await data.addMessage(personaId, "persona", reply)] };
  } catch (e) {
    return { error: engineMessage(e) };
  }
}

/** Sends one question. Both turns are stored only once the reply arrives, so a failure leaves no orphan. */
export async function sendInterviewMessageAction(projectId: string, personaId: string, text: string): Promise<ChatResult> {
  const message = text.trim().slice(0, MAX_MESSAGE);
  if (!message) return { error: "Type a question first." };
  const ctx = await interviewContext(projectId, personaId);
  if (!ctx) return { error: "That persona no longer exists." };
  const history: ChatTurn[] = (await data.listMessages(personaId)).map((m) => ({
    role: m.role === "user" ? "user" : "assistant",
    content: m.content,
  }));
  try {
    const reply = await chat({ ...ctx, history, message });
    const asked = await data.addMessage(personaId, "user", message);
    const answered = await data.addMessage(personaId, "persona", reply);
    return { messages: [asked, answered] };
  } catch (e) {
    return { error: engineMessage(e) };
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

export async function askPanelAction(projectId: string, question: string): Promise<{ roundId?: string; error?: string }> {
  const q = question.trim().slice(0, MAX_MESSAGE);
  if (!q) return { error: "Type a question first." };
  const p = await data.getProject(projectId);
  if (!p) return { error: "That project no longer exists." };
  const personas = await data.listPersonas(projectId);
  const ids = p.panel_persona_ids.filter((id) => personas.some((x) => x.id === id));
  if (!ids.length) return { error: "Add a few personas to the panel first." };
  return { roundId: await data.createPanelRound(projectId, q, ids) };
}

export async function answerPanelAction(
  projectId: string,
  roundId: string,
  personaId: string,
): Promise<{ content?: string; error?: string }> {
  const round = await data.getPanelRound(projectId, roundId);
  if (!round || !round.persona_ids.includes(personaId)) return { error: "That question no longer exists." };
  const ctx = await interviewContext(projectId, personaId);
  if (!ctx) return { error: "That persona no longer exists." };
  const history: ChatTurn[] = (await data.panelHistory(personaId, roundId)).flatMap((h) => [
    { role: "user" as const, content: h.question },
    { role: "assistant" as const, content: h.content },
  ]);
  try {
    const content = await chat({ ...ctx, history, message: round.question });
    await data.savePanelAnswer(roundId, personaId, { content });
    return { content };
  } catch (e) {
    const error = engineMessage(e);
    await data.savePanelAnswer(roundId, personaId, { error });
    return { error };
  }
}
