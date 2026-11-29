import { describe, expect, it } from "vitest";
import { assignerInput, collectQuotes, type Complaint, MAX_PER_PERSONA, painPointsSection, parseAssignments } from "./complaints";
import type { PersonaRow } from "./data";
import type { ProblemSeverity } from "./engine-types";

const persona = (id: string, name: string, extra: Partial<PersonaRow> = {}) =>
  ({
    id, project_id: "p", rank: 1, segment_id: id, segment_name: `${name}'s group`, persona_name: name, segment_type: "Business",
    segment: { segment_id: id, name: `${name}'s group`, persona_name: name }, preview: null, full_profile: null, complaints: null,
    ...extra,
  }) as PersonaRow;

const severity = (themes: { theme: string; evidence: { quote: string; source_url: string | null; source_platform?: string }[] }[]) =>
  ({ complaint_themes: themes.map((t) => ({ description: "", ...t, evidence: t.evidence.map((e) => ({ source_platform: "G2", ...e })) })) }) as unknown as ProblemSeverity;

const quote = (q: string): Complaint => ({ quote: q, theme: "Revenue", source_url: "https://g2.com/x", source_platform: "G2" });

describe("collectQuotes", () => {
  it("drops our own problem statement echoed back and keeps a repeated quote once, under its first theme", () => {
    const quotes = collectQuotes(severity([
      { theme: "Revenue", evidence: [
        { quote: "Clinics lose revenue", source_url: null, source_platform: "Problem Statement" },
        { quote: "Late cancellations never get filled.", source_url: "https://g2.com/a" },
      ] },
      { theme: "Slots", evidence: [{ quote: "late cancellations never get filled", source_url: "https://g2.com/b" }] },
    ]));
    expect(quotes).toEqual([{ quote: "Late cancellations never get filled.", theme: "Revenue", source_url: "https://g2.com/a", source_platform: "G2" }]);
  });

  it("keeps only sources a browser should follow", () => {
    const quotes = collectQuotes(severity([{ theme: "T", evidence: [
      { quote: "a", source_url: "javascript:alert(document.cookie)" },
      { quote: "b", source_url: "data:text/html,<script>alert(1)</script>" },
      { quote: "c", source_url: "not a url" },
      { quote: "d", source_url: "http://example.com/review" },
    ] }]));
    expect(quotes.map((q) => q.quote)).toEqual(["d"]);
  });

  it("has nothing to give without a severity", () => {
    expect(collectQuotes(null)).toEqual([]);
  });
});

describe("parseAssignments", () => {
  const owner = persona("11111111-1111-1111-1111-111111111111", "Rosa");
  const ops = persona("22222222-2222-2222-2222-222222222222", "Maya");
  const patient = persona("33333333-3333-3333-3333-333333333333", "Dev");
  const personas = [owner, ops, patient];
  const quotes = [quote("first"), quote("second"), quote("third")];

  it("gives one quote to every persona it fits", () => {
    const out = parseAssignments([{ quote: "Q2", personas: ["P1", "P2"] }], personas, quotes);
    expect(out).toEqual([
      { id: owner.id, complaints: [quotes[1]] },
      { id: ops.id, complaints: [quotes[1]] },
      { id: patient.id, complaints: [] },
    ]);
  });

  it("only attaches quotes to the personas it was given", () => {
    // Whatever the model answers, a label it wasn't shown never reaches a persona: not another
    // project's persona id, not a label past the end, not a quote that doesn't exist.
    const out = parseAssignments([
      { quote: "Q1", personas: ["P4", "99999999-9999-9999-9999-999999999999", "p1"] },
      { quote: "Q9", personas: ["P1"] },
      { quote: "Q3", personas: ["P3"] },
    ], personas, quotes);
    expect(out.map((x) => x.id)).toEqual(personas.map((p) => p.id));
    expect(out.flatMap((x) => x.complaints)).toEqual([quotes[2]]);
    expect(out[2].complaints).toEqual([quotes[2]]);
  });

  it("marks every persona as matched even when nothing fits", () => {
    expect(parseAssignments([], personas, quotes).every((x) => Array.isArray(x.complaints) && !x.complaints.length)).toBe(true);
  });

  it("keeps the engine's order, without repeats, up to the cap", () => {
    const many = Array.from({ length: MAX_PER_PERSONA + 5 }, (_, i) => quote(`q${i}`));
    const labels = many.map((_, i) => `Q${i + 1}`).reverse();
    const out = parseAssignments([...labels, "Q1"].map((q) => ({ quote: q, personas: ["P1"] })), [owner], many);
    expect(out[0].complaints).toEqual(many.slice(0, MAX_PER_PERSONA));
  });
});

describe("assignerInput", () => {
  it("labels personas and quotes in order and tells the model who each persona is", () => {
    const rosa = persona("a", "Rosa", {
      segment: { segment_id: "a", name: "Solo clinic owners", persona_name: "Rosa", description: "Run 1–3 rooms", key_characteristics: { problem_intensity: "Very High - every empty slot is lost income" } },
      segment_name: "Solo clinic owners",
    });
    const input = assignerInput([rosa, persona("b", "Dev")], [quote("x"), quote("y")]);
    expect(input.personaLabels).toEqual(["P1", "P2"]);
    expect(input.quoteLabels).toEqual(["Q1", "Q2"]);
    expect(input.text).toContain('P1: Rosa (Business). segment "Solo clinic owners": Run 1–3 rooms. problem intensity: Very High');
    expect(input.text).toContain("Q2 [Revenue]: y");
  });

  it("falls back to the preview's motivation when the segment's isn't text", () => {
    const dev = persona("c", "Dev", {
      segment: { segment_id: "c", name: "Runners", persona_name: "Dev", driving_motivation: ["not", "text"] as unknown as string },
      preview: { preview_name: "Dev", driving_motivation: "Wants early slots before long runs" },
    });
    expect(assignerInput([dev], []).text).toContain("Wants early slots before long runs");
  });
});

describe("painPointsSection", () => {
  it("is empty with nothing to say", () => {
    expect(painPointsSection(undefined, null)).toBe("");
    expect(painPointsSection("  ", [])).toBe("");
  });

  it("is the profile's pain points alone when no complaints matched", () => {
    const s = painPointsSection("Late cancellations cost two slots a week.", []);
    expect(s).toBe("## Your pain points\nLate cancellations cost two slots a week.");
  });

  it("makes matched complaints the persona's own experience, in its own words", () => {
    const s = painPointsSection(undefined, [quote("A no-show leaves an hour that can't be sold again.")]);
    expect(s).toContain("These happened to you");
    expect(s).toContain("in your own words");
    expect(s).toContain("never repeat them word for word");
    expect(s).toContain("- (Revenue) A no-show leaves an hour that can't be sold again.");
  });

  it("puts the profile's pain points before the complaints", () => {
    const s = painPointsSection("Prose first.", [quote("then this")]);
    expect(s.indexOf("Prose first.")).toBeLessThan(s.indexOf("then this"));
  });
});
