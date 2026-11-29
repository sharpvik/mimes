// Local development only: inserts a demo project ("Fernway", from the design
// kit's sample data) with segments and personas in the shape the engine
// actually returns (docs/api-examples/02-personas-analyze-segments.json), so the
// segment/persona/panel screens can be seen without a two-minute engine call.
// Chats still call the real engine.
//
// Apply the migrations first (npm run db:migrate), then:
//   node --env-file=.env.local scripts/seed-demo.mjs
import { readFile } from "node:fs/promises";
import pg from "pg";

if (!process.env.DB_URL?.includes("localhost")) {
  console.error("Refusing to seed: DB_URL does not point at localhost.");
  process.exit(1);
}

const segments = [
  ["s1", "Solo clinic owners", "Business", "Rosa Lindqvist", "Run 1–3 room practices and handle admin themselves", 48000, "Physiotherapist, practice owner", "Portland, OR", "Every empty hour comes straight out of her pocket, and she has no front desk to chase cancellations.",
    "Very High - every empty slot is lost income she cannot recover", "Immediate - wants the next cancellation filled, not next quarter's"],
  ["s2", "Clinic operations leads", "Business", "Maya Okafor", "Manage schedules for 4–10 practitioners", 21000, "Clinic operations lead", "Austin, TX", "Owns the calendar and every complaint about wait times; refilling gaps by phone eats her afternoons.",
    "High - refilling gaps by phone takes hours every week", "Short-term - would trial a tool within weeks if it plugs into the calendar"],
  ["s3", "Active weekend patients", "Consumer", "Dev Patel", "Book around training, want early slots", 2400000, "Product designer, weekend runner", "Chicago, IL", "Wants to be seen before long runs and will grab a 7am slot the moment one opens.",
    "Medium - annoyed by long waits but has workarounds", "Immediate - takes an earlier slot the moment one is offered"],
  ["s4", "Desk workers with chronic pain", "Consumer", "Aiko Mori", "Squeeze appointments into lunch breaks", 5100000, "Accountant", "San Jose, CA", "Only her lunch hour is free, so a cancelled 12:30 slot is exactly what she's waiting for.",
    "Medium-High - pain flares make waiting weeks for a slot hard", "Within a few weeks, whenever a lunchtime slot frees up"],
  ["s5", "Multi-site group managers", "Business", "Sam Rivera", "Oversee 3+ locations and a central front desk", 6200, "Group practice manager", "Denver, CO", "Reports utilization to the owners monthly and needs one waitlist across all sites.",
    "Moderate - utilization matters but is one metric among many", "Medium-term - would evaluate over the next few months alongside a software review"],
  ["s6", "Practice software resellers", "Supplier", "Tom Becker", "Bundle tools for clinics they already serve", 1800, "Practice software reseller", "Columbus, OH", "Clinics ask him about no-shows every week; he wants something he can bundle without support load.",
    "Low to Medium - a selling point for him, not his own problem", "Long-term - adds tools to his catalogue at the yearly contract renewal"],
].map(([id, name, type, persona, description, size, occupation, location, motivation, intensity, horizon], i) => ({
  // As the engine sends them: scores are always 0, and the type and motivation come only on the preview.
  segment: {
    segment_id: id, name, description, estimated_size: size, market_share_potential: 0, priority_score: +(0.9 - i * 0.05).toFixed(2),
    accessibility_score: 0, business_fit_score: 0, segment_gender: "Mixed", persona_name: persona,
    key_characteristics: {
      problem_intensity: intensity,
      time_horizon: horizon,
      decision_authority: type === "Consumer" ? "Sole decision-maker for their own care." : "Sole decision-maker for tools under $200 a month.",
      budget_range: type === "Supplier" ? "N/A (earns a margin on what he resells)" : "$20–$200 per month",
      tech_comfort: "Medium - comfortable with apps, needs a quick setup.",
      risk_tolerance: "Medium - wants proof it works for clinics like theirs.",
    },
  },
  preview: {
    preview_name: persona, occupation, location, segment_type: type, segment_id: id, segment_name: name, driving_motivation: motivation, estimated_size: size,
    preview_description: motivation, preview_metadata: { preview_number: i + 1, source_segment: name },
  },
}));

const full = {
  "Maya Okafor": {
    name: "Maya Okafor", confidence_score: 0.86,
    metadata: { segment_name: "Clinic operations leads", segment_classification: "B2B", persona_number: 1 },
    demographics: { age: 34, location: "Austin, TX", education: "BA, Health Administration", family_status: "Married, one kid", occupation: "Clinic operations lead", gender: "Female", languages: "English, Yoruba", income: "$68K", income_source: "Salary" },
    psychographics: {
      goals: ["Fill cancelled slots without phone calls", "Cut front-desk overtime", "Keep practitioners fully booked"],
      values: ["Reliability", "Fairness to patients", "Calm front desk"],
      motivations: ["Predictable schedules", "Looking good to the owners", "Fewer angry voicemails", "Time back for real work", "Happier practitioners", "Shorter wait lists"],
      frustrations: ["Tools that need a week of setup", "Patients who ignore texts", "Paying per seat for features nobody uses"],
      personality_traits: ["Organized", "Skeptical of new tools", "Direct"],
      lifestyle_preferences: ["Plans the week on Sunday night", "Runs on coffee and checklists"],
    },
    market_insights: { segment_size: 21000, market_share: 0, growth_potential: 0.6, competitive_threats: ["Built-in waitlists in practice software", "Front-desk staff doing it by phone"], marketing_channels: ["Practice-manager Facebook groups", "Vendor demos at regional conferences", "Peer referrals", "Physio association newsletters", "LinkedIn"], avg_customer_value: "$1,400/yr", spending_behavior: "Will pay a flat monthly fee; rejects per-practitioner pricing" },
    ai_generated_content: {
      bio: "Maya keeps a seven-practitioner clinic running. She owns the calendar, the front desk team and every complaint about wait times. She's tried two scheduling add-ons and dropped both within a month.",
      solution_narrative: "Fernway fills Maya's Friday gaps without her picking up the phone, as long as it plugs into the calendar she already has.",
      pain_point_analysis: "Late cancellations cost the clinic two or three slots a week. The waitlist is a sticky note, so filling a gap means an afternoon of calls.",
      channel_recommendations: ["Practice-manager communities", "Peer referrals from other clinics", "A five-minute calendar connection demo"],
      competitive_positioning: "Position against the built-in waitlist of practice software: Fernway texts the right patients automatically and books the first yes.",
    },
  },
  "Dev Patel": {
    name: "Dev Patel", confidence_score: 0.71,
    metadata: { segment_name: "Active weekend patients", segment_classification: "B2C", persona_number: 2 },
    demographics: { age: 27, location: "Chicago, IL", education: "BFA, Interaction Design", family_status: "Single", occupation: "Product designer, weekend runner", gender: "Male", languages: "English, Gujarati", income: "$94K", income_source: "Salary" },
    psychographics: {
      goals: ["Get seen before long runs", "Book without calling", "Keep training on schedule"],
      values: ["Convenience", "Control", "Performance"],
      motivations: ["Performance", "Convenience", "Feeling in control of recovery", "Not missing races", "Avoiding phone calls", "Earlier appointments"],
      frustrations: ["Phone-only booking", "Two-week waits", "Reminder texts with no reschedule link"],
      personality_traits: ["Impatient", "Tech-savvy", "Routine-driven"],
      lifestyle_preferences: ["Runs before work", "Books everything on his phone"],
    },
    market_insights: { segment_size: 2400000, market_share: 0, growth_potential: 0.8, competitive_threats: ["Clinics' own booking apps"], marketing_channels: ["Strava clubs", "Running subreddits", "Instagram", "Race expos", "Clinic front desks"], avg_customer_value: "$0 (clinic pays)", spending_behavior: "Pays out of pocket for recovery; values time over money" },
    ai_generated_content: {
      bio: "Dev is training for his second marathon and sees a physio every few weeks for a cranky knee. He books on his phone, hates calling anyone, and will happily take a 7am slot if it means getting in sooner.",
      solution_narrative: "A text that says a slot opened and a one-word reply to book it is exactly how Dev wants this to work.",
      pain_point_analysis: "The next available slot at his clinic is usually ten days out, which collides with his training plan.",
      channel_recommendations: ["An invite from the clinic at checkout", "SMS opt-in, not an app download"],
      competitive_positioning: "No app to download is the win for Dev compared with clinic booking apps.",
    },
  },
};

const project = {
  name: "Fernway (demo)",
  business_idea: "A booking tool for small physio clinics that fills last-minute cancellations from a smart waitlist, so clinics stop losing Friday afternoons to no-shows.",
  region: "United States",
  development_stage: "mvp",
  analysis: {
    summary: "Fernway helps independent physiotherapy clinics recover revenue lost to late cancellations. It keeps a ranked waitlist of patients who want earlier slots and texts them the moment a gap opens.",
    shortDescription: "A smart waitlist that fills last-minute physio cancellations by text.",
    problemStatement: "Small clinics lose 8–12% of booked hours to no-shows and late cancellations. Front-desk staff spend hours calling patients to fill gaps, and most slots still go empty.",
    solution: "An add-on to the clinic's existing calendar that detects cancellations, offers the slot to the best-matched waitlisted patients by SMS, and confirms the first yes automatically.",
    howItWorks: "Clinics connect their calendar in five minutes. Patients opt in to the waitlist with preferred times. When a slot frees up, Fernway messages the top matches in order and books whoever replies first.",
  },
};

// The recorded severity response for this very idea, and its quotes matched
// to the personas as lib/complaint-runs.ts would (patients and the reseller get none).
const severity = JSON.parse(await readFile(new URL("../docs/api-examples/problem-severity-enhance.response.json", import.meta.url), "utf8")).data;
const quotes = new Map();
for (const t of severity.complaint_themes) {
  for (const e of t.evidence) {
    if (e.source_url && !quotes.has(e.quote)) quotes.set(e.quote, { quote: e.quote, theme: t.theme, source_url: e.source_url, source_platform: e.source_platform });
  }
}
const matching = (...parts) => [...quotes.values()].filter((q) => parts.some((p) => q.quote.includes(p)));
const complaints = {
  "Rosa Lindqvist": matching("more than the session fee", "hundreds of dollars a month", "perishable inventory", "unpaid hour", "never get filled"),
  "Maya Okafor": matching("after the reminder fires", "Frees my time up", "phone-heavy outreach", "Replacing outbound phone calls", "never get filled", "should have been filled automatically"),
  "Sam Rivera": matching("never get filled", "hemorrhaging appointments"),
};

const client = new pg.Client({ connectionString: process.env.DB_URL });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("DELETE FROM projects WHERE name = $1", [project.name]);
  const { rows: [{ id }] } = await client.query(
    `INSERT INTO projects (name, business_idea, region, development_stage, test_focus, analysis, analysis_ms, segments_status, segments, severity, severity_status)
     VALUES ($1, $2, $3, $4, $5, $6, 9400, 'ready', $7, $8, 'ready') RETURNING id`,
    [project.name, project.business_idea, project.region, project.development_stage, ["Pain points", "Pricing"], project.analysis, JSON.stringify(segments.map((s) => s.segment)), severity],
  );
  const ids = [];
  for (const [i, s] of segments.entries()) {
    const f = full[s.segment.persona_name] ?? null;
    const { rows: [row] } = await client.query(
      `INSERT INTO personas (project_id, rank, segment_id, segment_name, persona_name, segment_type, segment, preview, full_profile, full_status, complaints)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [id, i + 1, s.segment.segment_id, s.segment.name, s.segment.persona_name, s.preview.segment_type, s.segment, s.preview, f, f ? "ready" : "none",
        JSON.stringify(complaints[s.segment.persona_name] ?? [])],
    );
    ids.push(row.id);
  }
  await client.query("UPDATE projects SET panel_persona_ids = $2 WHERE id = $1", [id, ids.slice(0, 3)]);
  await client.query("COMMIT");
  console.log(`Seeded "${project.name}" (${id}) with ${ids.length} personas.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
