// Calls each AI engine endpoint with realistic, chained data and records
// every exchange to NN-<name>.json beside this file. No credentials are sent.
// Run: node docs/api-examples/record.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = "https://boris-ai-engine-886709362452.us-central1.run.app";
const outDir = process.argv[2] ?? new URL(".", import.meta.url).pathname;
await mkdir(outDir, { recursive: true });

let n = 0;
async function call(name, path, body, timeoutS, { allowFailure = false } = {}) {
  const sentAt = new Date().toISOString();
  const t0 = performance.now();
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutS * 1000),
  });
  const durationS = +((performance.now() - t0) / 1000).toFixed(2);
  const text = await res.text();
  let response;
  try { response = JSON.parse(text); } catch { response = text; }
  const file = `${String(++n).padStart(2, "0")}-${name}.json`;
  const record = {
    endpoint: `POST ${path}`,
    sent_at: sentAt,
    status: res.status,
    duration_s: durationS,
    request: body,
    response,
  };
  await writeFile(join(outDir, file), JSON.stringify(record, null, 2) + "\n");
  console.log(`${file}: ${res.status} in ${durationS}s`);
  if (!res.ok && !allowFailure) throw new Error(`${path} answered ${res.status}`);
  return res.ok ? response : null;
}

const idea = {
  name: "Kinfolk Care",
  business_idea:
    "A subscription app that matches adult children with vetted, background-checked " +
    "in-home caregivers for their aging parents. Families book recurring shifts, " +
    "caregivers log visit notes, medications and mood after each visit, and the whole " +
    "family gets a shared timeline and alerts. Revenue is a monthly membership plus a " +
    "15% booking fee on caregiver hours.",
  region: "Austin, Texas, United States",
  development_stage: "mvp",
  project_status: "active",
};

// 1. Project narrative
const analyzed = await call("projects-analyze", "/api/projects/analyze", idea, 90);
const p = analyzed.data;

// 2. Segments and personas, from the same idea
const personas = await call(
  "personas-analyze-segments",
  "/api/personas/analyze-segments",
  {
    business_idea: idea.business_idea,
    project_name: idea.name,
    region: idea.region,
    subscription_tier: "pro",
    max_full_personas: 1,
  },
  300,
  { allowFailure: true },
);
// The persona endpoint is broken on the service right now; fall back to a
// hand-written persona in the documented Persona shape so chat still runs.
const full = personas?.data.full_personas[0] ?? {
  name: "Priya Raman",
  demographics: {
    age: 46,
    location: "Round Rock, Texas",
    education: "MBA, University of Texas at Austin",
    family_status: "Married, two teenagers; widowed mother lives alone 20 minutes away",
    occupation: "Senior program manager at a semiconductor company",
    gender: "Female",
    languages: "English, Tamil",
    income: "$185,000 household",
  },
  psychographics: {
    goals: [
      "Keep her mother living independently at home for as long as it is safe",
      "Stop leaving work mid-day to handle care emergencies",
      "Share the care load fairly with her brother in Seattle",
    ],
    values: ["Family duty", "Reliability", "Transparency"],
    motivations: ["Peace of mind", "Time back", "Visibility into daily care"],
    frustrations: [
      "Agency caregivers who change every week and do not know her mother",
      "No record of what happened during a visit",
      "Coordinating with her brother over scattered text threads",
    ],
  },
  market_insights: {
    spending_behavior: "Pays for quality and convenience; researches carefully before committing",
  },
  ai_generated_content: {
    solution_narrative:
      "Kinfolk Care would give Priya one consistent caregiver and a shared timeline her brother can see too.",
  },
};
const d = full.demographics, ps = full.psychographics;

// 3. Chat with the persona, as the app would build the request
const persona = {
  persona_name: full.name,
  occupation: d.occupation,
  age: d.age,
  location: d.location,
  income: d.income,
  gender: d.gender,
  education: d.education,
  languages: d.languages,
  family_status: d.family_status,
  spending_behavior: full.market_insights?.spending_behavior,
  solution_narrative: full.ai_generated_content?.solution_narrative,
  key_pain_points: ps.frustrations,
  psychographics: {
    goals: ps.goals,
    values: ps.values,
    motivations: ps.motivations,
    frustrations: ps.frustrations,
  },
};
const project = {
  name: idea.name,
  businessIdea: idea.business_idea,
  region: idea.region,
  problem: p.problemStatement,
  solution: p.solution,
  howItWorks: p.howItWorks,
  developmentStage: idea.development_stage,
  competitors: ["Care.com", "Honor", "Home Instead", "Papa"],
};
const otherPersonas = (personas?.data.preview_personas ?? [
  { preview_name: "Marcus Delgado", occupation: "Certified nursing assistant" },
  { preview_name: "Linda Okafor", occupation: "Retired schoolteacher" },
])
  .filter((x) => x.preview_name !== full.name)
  .slice(0, 4)
  .map((x) => ({ persona_name: x.preview_name, occupation: x.occupation }));

const opener = await call(
  "avatar-chat-start",
  "/api/avatar/chat",
  { persona, project, otherPersonas, history: [], isStart: true },
  30,
);

const question =
  "If we charged $49 a month plus the booking fee, what would make you trust a " +
  "caregiver you found through us enough to leave them alone with your parent?";
await call(
  "avatar-chat-message",
  "/api/avatar/chat",
  {
    persona,
    project,
    otherPersonas,
    history: [{ role: "assistant", content: opener.response }],
    message: question,
  },
  30,
);
