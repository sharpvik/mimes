import "server-only";
import { after } from "next/server";
import OpenAI from "openai";
import type { ReasoningEffort } from "openai/resources/shared";
import { type Assignment, assignerInput, assignmentSchema, collectQuotes, parseAssignments } from "./complaints";
import * as data from "./data";
import { CHAT_MODEL, usageOf } from "./interviews";

// Matches the complaints the severity run found online to the personas who
// would say them about their own lives, one persona per quote, so interviews
// and panels draw on them without two personas telling the same story. Runs whenever either side changes: a new severity score, or new
// personas. A failure costs the persona its quotes, never the run that
// triggered it.

// Telling a patient's complaint from a clinic owner's is a judgement call.
const ASSIGN_REASONING: ReasoningEffort = "low";

const INSTRUCTIONS = `You help a startup founder prepare customer interviews. You get the personas the founder will interview and quotes from real people online complaining about the problem the product addresses. For each quote, name the personas who could have written it about their own life or work.

- List everyone a quote fits, the best fit first. Each quote ends up with just one of them, so only list people it really fits. Leave out quotes that fit nobody.
- Match on whose problem it is. A clinic owner's lost revenue is not a patient's complaint; a patient's long wait is not a software reseller's.
- Only take quotes that describe the pain itself: what goes wrong, what it costs, what it takes to cope. Leave out vendor copy and product descriptions ("X fills cancelled slots automatically"), praise for a product that solved it, and advice addressed to the reader ("Treat every no-show as…").
- Return only the quotes you assign.`;

export async function assignComplaints(projectId: string) {
  try {
    const [project, personas] = await Promise.all([data.getProject(projectId), data.listPersonas(projectId)]);
    const severity = project?.severity;
    if (!severity || !personas.length) return;
    const quotes = collectQuotes(severity);
    let assignments: Assignment[] = [];
    if (quotes.length) {
      const input = assignerInput(personas, quotes);
      const res = await new OpenAI().responses.create({
        model: CHAT_MODEL,
        instructions: INSTRUCTIONS,
        input: input.text,
        text: { format: { type: "json_schema", name: "complaints", schema: assignmentSchema(input.personaLabels, input.quoteLabels), strict: true } },
        reasoning: { effort: ASSIGN_REASONING },
        // Reasoning counts against it too; a cut-off answer is thrown away below, not half-saved.
        max_output_tokens: 8000,
        store: false,
      });
      await data.logUsage(projectId, "complaints", CHAT_MODEL, usageOf(res));
      if (res.status === "incomplete") throw new Error(`answer cut off: ${res.incomplete_details?.reason ?? "unknown"}`);
      assignments = (JSON.parse(res.output_text) as { assignments: Assignment[] }).assignments;
    }
    await data.saveComplaints(projectId, severity, parseAssignments(assignments, personas, quotes));
  } catch (e) {
    console.error("complaints assignment failed", projectId, e);
  }
}

/**
 * Matches personas that never were, in the background: projects scored before
 * matching existed, and matches that failed. Cheap when there's nothing to do.
 */
export async function matchMissingComplaints(projectId: string) {
  if (await data.claimComplaintsMatch(projectId)) after(() => assignComplaints(projectId));
}
