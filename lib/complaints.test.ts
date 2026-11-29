import { describe, expect, it } from "vitest";
import { assignerInput, collectQuotes, type Complaint, MAX_PER_PERSONA, MAX_SOURCES, painPointsSection, parseAssignments, parseReply, resolveSources } from "./complaints";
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

  it("gives a quote that fits several personas to just one of them", () => {
    const out = parseAssignments([{ quote: "Q2", personas: ["P1", "P2"] }], personas, quotes);
    expect(out).toEqual([
      { id: owner.id, complaints: [quotes[1]] },
      { id: ops.id, complaints: [] },
      { id: patient.id, complaints: [] },
    ]);
  });

  it("shares quotes out among the personas they all fit, so no two tell the same story", () => {
    const six = Array.from({ length: 6 }, (_, i) => quote(`q${i}`));
    const out = parseAssignments(six.map((_, i) => ({ quote: `Q${i + 1}`, personas: ["P1", "P2", "P3"] })), personas, six);
    expect(out.map((x) => x.complaints.length)).toEqual([2, 2, 2]);
    const all = out.flatMap((x) => x.complaints.map((c) => c.quote));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(6);
  });

  it("goes to the better fit when two personas have as many", () => {
    const out = parseAssignments([{ quote: "Q1", personas: ["P2", "P1"] }, { quote: "Q2", personas: ["P2", "P1"] }], personas, quotes);
    expect(out[1].complaints).toEqual([quotes[0]]);
    expect(out[0].complaints).toEqual([quotes[1]]);
  });

  it("places a persona's own quotes first, so one with only shared quotes isn't left short", () => {
    const ten = Array.from({ length: 10 }, (_, i) => quote(`q${i}`));
    // Q1 and Q2 fit both; the other eight fit only P1. P2 gets both shared ones.
    const out = parseAssignments(ten.map((_, i) => ({ quote: `Q${i + 1}`, personas: i < 2 ? ["P1", "P2"] : ["P1"] })), personas, ten);
    expect(out[0].complaints).toEqual(ten.slice(2));
    expect(out[1].complaints).toEqual(ten.slice(0, 2));
  });

  it("leaves a quote with the persona who already has it, while it still fits", () => {
    // Rosa has told "second" in an interview. A later match would give it to Maya (fewer quotes): it stays with Rosa.
    const rosa = { ...owner, complaints: [quotes[0], quotes[1]] };
    const maya = { ...ops, complaints: [] };
    const again = [{ quote: "Q1", personas: ["P1"] }, { quote: "Q2", personas: ["P2", "P1"] }, { quote: "Q3", personas: ["P2", "P1"] }];
    const out = parseAssignments(again, [rosa, maya, patient], quotes);
    expect(out[0].complaints).toEqual([quotes[0], quotes[1]]);
    expect(out[1].complaints).toEqual([quotes[2]]);
    // No longer fits her: it moves on.
    const moved = parseAssignments([{ quote: "Q2", personas: ["P2"] }], [rosa, maya, patient], quotes);
    expect(moved[0].complaints).toEqual([]);
    expect(moved[1].complaints).toEqual([quotes[1]]);
  });

  it("shares out quotes that several personas held under the old rule", () => {
    const four = Array.from({ length: 4 }, (_, i) => quote(`q${i}`));
    const both = [{ ...owner, complaints: four }, { ...ops, complaints: four }];
    const out = parseAssignments(four.map((_, i) => ({ quote: `Q${i + 1}`, personas: ["P1", "P2"] })), both, four);
    expect(out.map((x) => x.complaints.length)).toEqual([2, 2]);
    expect(new Set(out.flatMap((x) => x.complaints.map((c) => c.quote))).size).toBe(4);
  });

  it("counts everyone named for a quote the model lists twice", () => {
    const out = parseAssignments([{ quote: "Q1", personas: ["P1"] }, { quote: "Q2", personas: ["P1"] }, { quote: "Q2", personas: ["P2"] }], personas, quotes);
    expect(out[0].complaints).toEqual([quotes[0]]);
    expect(out[1].complaints).toEqual([quotes[1]]);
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

  it("keeps the engine's order, without repeats, and passes a full persona's extra quotes on", () => {
    const many = Array.from({ length: MAX_PER_PERSONA + 3 }, (_, i) => quote(`q${i}`));
    const labels = many.map((_, i) => `Q${i + 1}`).reverse();
    // P1 alone for the first twelve, then P1 or P2: once P1 is full the rest go to P2.
    const answers = [...labels, "Q1"].map((q) => ({ quote: q, personas: Number(q.slice(1)) > MAX_PER_PERSONA ? ["P1", "P2"] : ["P1"] }));
    const out = parseAssignments(answers, [owner, ops], many);
    expect(out[0].complaints).toEqual(many.slice(0, MAX_PER_PERSONA));
    expect(out[1].complaints).toEqual(many.slice(MAX_PER_PERSONA));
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
    expect(s).toContain("[1] (Revenue) A no-show leaves an hour that can't be sold again.");
  });

  it("puts the profile's pain points before the complaints", () => {
    const s = painPointsSection("Prose first.", [quote("then this")]);
    expect(s.indexOf("Prose first.")).toBeLessThan(s.indexOf("then this"));
  });
});

describe("resolveSources", () => {
  const own = [quote("one"), quote("two"), quote("three")];

  it("maps the numbers a reply names to that persona's complaints, once each", () => {
    expect(resolveSources([2, 2, 1], own)).toEqual([own[1], own[0]]);
  });

  it("never resolves a number to anything outside the persona's own list", () => {
    // Out of range, zero, negative, fractional, a string that looks like a number, a made-up source.
    const junk = [0, -1, 4, 99, 1.5, "1", null, { source_url: "https://evil.example" }];
    expect(resolveSources(junk, own)).toEqual([]);
    expect(resolveSources([1], [])).toEqual([]);
    expect(resolveSources([1], null)).toEqual([]);
  });

  it("keeps at most a couple", () => {
    expect(resolveSources([1, 2, 3], own)).toHaveLength(MAX_SOURCES);
  });
});

describe("parseReply", () => {
  it("reads what was said and the numbers named", () => {
    expect(parseReply('{"reply":" It cost us twelve minutes. ","sources":[1]}')).toEqual({ text: "It cost us twelve minutes.", numbers: [1] });
  });

  it("treats missing or odd sources as none", () => {
    expect(parseReply('{"reply":"Hi"}')).toEqual({ text: "Hi", numbers: [] });
    expect(parseReply('{"reply":"Hi","sources":"1"}')).toEqual({ text: "Hi", numbers: [] });
  });

  it("keeps what made it out of an answer cut off by the token limit, without sources", () => {
    expect(parseReply('{"reply":"It cost us tw')).toEqual({ text: "It cost us tw", numbers: [] });
    expect(parseReply('{"reply":"She said \\"no\\" and then\\n\\u00e9t\\u00')).toEqual({ text: 'She said "no" and then\nét', numbers: [] });
    expect(parseReply('{"reply":"Half an escape \\')).toEqual({ text: "Half an escape", numbers: [] });
    expect(parseReply('{"reply":"All of it.","sources":[1,')).toEqual({ text: "All of it.", numbers: [] });
  });

  it("is nothing when there's no reply to show: empty or not JSON", () => {
    expect(parseReply('{"reply":"')).toBeUndefined();
    expect(parseReply('{"reply":"  ","sources":[]}')).toBeUndefined();
    expect(parseReply("null")).toBeUndefined();
    expect(parseReply("Sure! Here's my answer")).toBeUndefined();
  });
});
