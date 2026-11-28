import "server-only";
import OpenAI from "openai";
import type { ReasoningEffort } from "openai/resources/shared";
import { imageParts, imagesPhrase } from "./attachments";
import * as data from "./data";
import { CHAT_MODEL, usageOf } from "./interviews";
import { personaView } from "./persona";

// Action points: after each interview exchange and each finished panel
// round, a model reads the new conversation against the project's open
// points and either records a new point or backs an existing one with the
// quote. Runs after the response; a failure costs a point, never an answer.

// Judging impact and spotting duplicates is where a little thinking pays.
const EXTRACT_REASONING: ReasoningEffort = "low";

/** New or backed points per exchange or panel round; the instructions ask for the same. */
const MAX_POINTS = 3;

export const CATEGORIES = ["pain", "pricing", "feature", "audience", "messaging", "risk"] as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["points"],
  properties: {
    points: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["existing_id", "title", "detail", "category", "impact", "quote", "speaker"],
        properties: {
          existing_id: { type: ["string", "null"], description: "Id of the open point this repeats, or null for a new point." },
          title: { type: "string" },
          detail: { type: "string" },
          category: { type: "string", enum: CATEGORIES },
          impact: { type: "integer", enum: [1, 2, 3] },
          quote: { type: "string" },
          speaker: { type: "string" },
        },
      },
    },
  },
} as const;

type Extracted = { existing_id: string | null; title: string; detail: string; category: string; impact: number; quote: string; speaker: string };

const INSTRUCTIONS = `You help a startup founder turn customer conversations into action. An action point is one concrete thing the founder should do, concluded from what customers said: "Add Google Calendar integration", "Price it at a flat $20/month instead of per seat", "Lead with time saved, not revenue recovered". It changes what they build, how they price it, who they sell to, or how they describe it.

The founder may have shown images (a design, a mockup, packaging, a page). When customers react to one, name the change in terms of what was shown: "Make the price on the pack front readable at arm's length", "Drop the dark theme from the landing page".

Read the new part of the conversation against the open points. Most exchanges add nothing new: return an empty list, or back an existing point. Small talk, a customer restating the pitch, generic praise and vague wishes ("make it easy") are never points.

- Record at most 3 points, the most consequential ones. When something matches an open point, back that point (existing_id) instead of writing a near-duplicate.
- Be specific. Name the integration, the price, the channel, the number, whenever the customer gave one. A title the founder can't act on tomorrow is too vague.
- title: an imperative under 12 words.
- detail: one or two sentences on why, grounded in what was said.
- category: pain (a problem to solve), pricing, feature, audience (who to sell to), messaging (how to describe it), or risk (a reason they wouldn't buy or would leave).
- impact: 3 only when the customer says it decides whether they'd buy, pay or stay; 2 when it clearly matters to them; 1 when it's worth noting. Most points are 1 or 2.
- quote: the customer's own words that back it, short, copied exactly from the transcript.
- speaker: the name of the customer who said it, as in the transcript, without their occupation.
- existing_id: the id of the open point this backs, or null for a new point.

Never invent a quote, and never use the founder's words as evidence.`;

type Speaker = { id: string; name: string };

/** "Maya Okafor (Clinic operations lead)" and "maya okafor" both find Maya. */
const speakerKey = (s: string) => s.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();

async function extract(
  projectId: string,
  transcript: string,
  images: data.AttachmentRow[],
  speakers: Map<string, Speaker>,
  where: { messageId?: string; panelRoundId?: string },
) {
  const [project, open, shown] = await Promise.all([data.getProject(projectId), data.openActionPoints(projectId), imageParts(images)]);
  if (!project) return;
  const text = [
    `Product: ${project.name}. ${project.analysis?.shortDescription || project.business_idea}`,
    `Open action points:\n${open.length ? open.map((p) => `#${p.id} [impact ${p.impact}] ${p.title}`).join("\n") : "(none yet)"}`,
    `New conversation:\n${transcript}`,
  ].join("\n\n");
  const res = await new OpenAI().responses.create({
    model: CHAT_MODEL,
    instructions: INSTRUCTIONS,
    input: shown.length
      ? [{ role: "user", content: [{ type: "input_text", text: `${text}\n\nThe images the founder showed:` }, ...shown] }]
      : text,
    text: { format: { type: "json_schema", name: "action_points", schema: SCHEMA, strict: true } },
    reasoning: { effort: EXTRACT_REASONING },
    max_output_tokens: 2000,
    store: false,
  });
  await data.logUsage(projectId, "action_points", CHAT_MODEL, usageOf(res));
  const { points } = JSON.parse(res.output_text) as { points: Extracted[] };
  for (const p of points.slice(0, MAX_POINTS)) {
    const who = speakers.get(speakerKey(p.speaker)) ?? (speakers.size === 1 ? [...speakers.values()][0] : undefined);
    if (!who || !p.quote.trim()) continue;
    const evidence = { personaId: who.id, personaName: who.name, quote: p.quote.trim(), ...where };
    const id = p.existing_id?.replace(/^#/, "");
    if (id && /^\d+$/.test(id) && (await data.reinforceActionPoint(projectId, id, p.impact, evidence))) continue;
    await data.addActionPoint(projectId, { title: p.title.trim(), detail: p.detail.trim(), category: p.category, impact: p.impact }, evidence);
  }
}

const speaker = (x: data.PersonaRow) => {
  const v = personaView(x);
  return { name: v.name, label: `${v.name}${v.occupation ? ` (${v.occupation})` : ""}` };
};

/** What the founder said, with a note when they showed images (sent alongside). */
const founderLine = (prefix: string, text: string, images: number) =>
  `${prefix}: ${[text, images ? `[showed ${imagesPhrase(images)}]` : ""].filter(Boolean).join(" ")}`;

/** Reads one interview exchange. */
export async function pointsFromInterview(projectId: string, personaId: string, question: string, images: data.AttachmentRow[], answer: string, messageId: string) {
  try {
    const persona = await data.getPersona(projectId, personaId);
    if (!persona) return;
    const s = speaker(persona);
    const transcript = `${founderLine("Founder", question, images.length)}\n${s.label}: ${answer}`;
    await extract(projectId, transcript, images, new Map([[speakerKey(s.name), { id: persona.id, name: s.name }]]), { messageId });
  } catch (e) {
    console.error("action points from interview failed", personaId, e);
  }
}

/**
 * Reads a whole panel round once its last answer is in, or with `personaId`,
 * one answer retried after the round was already read.
 */
export async function pointsFromPanel(projectId: string, round: { id: string; question: string; attachments: data.AttachmentRow[] }, personaId?: string) {
  const roundId = round.id;
  try {
    const [answers, personas] = await Promise.all([data.panelRoundAnswers(roundId, personaId), data.listPersonas(projectId)]);
    const byId = new Map(personas.map((x) => [x.id, x]));
    const speakers = new Map<string, Speaker>();
    const lines = [founderLine("Founder (to the whole panel)", round.question, round.attachments.length)];
    for (const a of answers) {
      const x = byId.get(a.persona_id);
      if (!x) continue;
      const s = speaker(x);
      speakers.set(speakerKey(s.name), { id: x.id, name: s.name });
      lines.push(`${s.label}: ${a.content}`);
    }
    if (speakers.size) await extract(projectId, lines.join("\n"), round.attachments, speakers, { panelRoundId: roundId });
    if (!personaId) await data.finishPanelRoundPoints(roundId, "ready");
  } catch (e) {
    console.error("action points from panel failed", roundId, e);
    if (!personaId) await data.finishPanelRoundPoints(roundId, "failed");
  }
}
