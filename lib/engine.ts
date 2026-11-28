import "server-only";
import type { ProblemSeverity, ProjectAnalysis, SegmentAnalysis, SegmentRequest } from "./engine-types";

// The engine answers with { success, data | response | error }. Browsers
// cannot call it (no CORS), so every call goes through here, on the server.

export class EngineError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** The engine itself refused, in its own JSON envelope; not a proxy, an outage or a missing route. */
    readonly answered = false,
  ) {
    super(message);
    this.name = "EngineError";
  }
}

function baseUrl(): string {
  const url = process.env.PLATFORM_BASE_URL;
  if (!url) throw new EngineError("PLATFORM_BASE_URL is not set");
  return url.replace(/\/+$/, "");
}

async function post<T>(path: string, body: unknown, timeoutS: number): Promise<T> {
  let res: Response;
  try {
    res = await fetch(baseUrl() + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutS * 1000),
      cache: "no-store",
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    throw new EngineError(timedOut ? `Timed out after ${timeoutS}s` : "Could not reach the AI engine");
  }
  const text = await res.text();
  let json: { success?: boolean; error?: string } & Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new EngineError(`Unexpected ${res.status} response from the AI engine`, res.status);
  }
  if (!res.ok || json.success === false) {
    throw new EngineError(json.error || `AI engine answered ${res.status}`, res.status, json.success === false);
  }
  return json as T;
}

// Timeouts follow the reference's recommendations (section 4).

export async function analyzeProject(input: {
  name: string;
  business_idea: string;
  region: string;
  development_stage?: string;
}): Promise<ProjectAnalysis> {
  const res = await post<{ data: ProjectAnalysis }>("/api/projects/analyze", input, 90);
  return res.data;
}

/** Shown when the crawl finds nothing: retrying the same wording finds nothing again. */
export const NO_EVIDENCE = "We couldn't find people complaining about this problem online. Describe the idea more specifically and analyze it again.";

/** Scores the problem against complaints the engine crawls for: 20–60s. */
export async function enhanceProblemSeverity(input: { problem: string; solution?: string; projectName?: string }): Promise<ProblemSeverity> {
  let res: { data?: Partial<ProblemSeverity> };
  try {
    res = await post<{ data?: Partial<ProblemSeverity> }>("/api/problem-severity/enhance", input, 120);
  } catch (e) {
    // The reference: the engine's own 404 means nobody online talks about the problem as worded, not a fault.
    if (e instanceof EngineError && e.status === 404 && e.answered) throw new EngineError(NO_EVIDENCE, 404, true);
    throw e;
  }
  return severity(res.data);
}

/** The result as the page can always render it; a reply without the scores is a failure. */
function severity(d: Partial<ProblemSeverity> | undefined): ProblemSeverity {
  const score = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : undefined);
  const overall = score(d?.overall_score, 100);
  if (!d || overall === undefined) throw new EngineError("The AI engine answered without a score");
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? v : []);
  return {
    urgency_score: score(d.urgency_score, 10) ?? 0,
    intensity_score: score(d.intensity_score, 10) ?? 0,
    frequency_score: score(d.frequency_score, 10) ?? 0,
    urgency_justification: text(d.urgency_justification),
    intensity_justification: text(d.intensity_justification),
    frequency_justification: text(d.frequency_justification),
    overall_score: overall,
    severity_classification: (["critical", "moderate", "minor"] as const).find((c) => c === d.severity_classification) ?? "minor",
    expected_cadence: text(d.expected_cadence),
    complaint_themes: list<ProblemSeverity["complaint_themes"][number]>(d.complaint_themes).map((t) => ({
      theme: text(t?.theme),
      description: text(t?.description),
      evidence: list<ProblemSeverity["complaint_themes"][number]["evidence"][number]>(t?.evidence)
        .filter((e) => typeof e?.quote === "string")
        .map((e) => ({ quote: e.quote, source_url: typeof e.source_url === "string" ? e.source_url : null, source_platform: text(e.source_platform) || "Web" })),
    })),
    most_common_workaround: text(d.most_common_workaround),
    economic_signal: text(d.economic_signal),
    // The service coerces this to "go" from 40 up; follow it when the field is missing.
    go_no_go: d.go_no_go === "go" || d.go_no_go === "no_go" ? d.go_no_go : overall >= 40 ? "go" : "no_go",
    final_verdict: text(d.final_verdict),
    sources: list<ProblemSeverity["sources"][number]>(d.sources)
      .filter((x) => typeof x?.url === "string")
      .map((x) => ({ platform: text(x.platform) || "Web", title: text(x.title), url: x.url, evidence_count: Number(x.evidence_count) || 0 })),
  };
}

export async function analyzeSegments(input: SegmentRequest): Promise<SegmentAnalysis> {
  const res = await post<{ data: SegmentAnalysis }>("/api/personas/analyze-segments", input, 300);
  return res.data;
}
