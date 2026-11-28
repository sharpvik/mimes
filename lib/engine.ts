import "server-only";
import type {
  ChatRequest,
  ProjectAnalysis,
  SegmentAnalysis,
  SegmentRequest,
} from "./engine-types";

// The engine answers with { success, data | response | error }. Browsers
// cannot call it (no CORS), so every call goes through here, on the server.

export class EngineError extends Error {
  constructor(
    message: string,
    readonly status?: number,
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
    throw new EngineError(json.error || `AI engine answered ${res.status}`, res.status);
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

export async function analyzeSegments(input: SegmentRequest): Promise<SegmentAnalysis> {
  const res = await post<{ data: SegmentAnalysis }>("/api/personas/analyze-segments", input, 300);
  return res.data;
}

export async function chat(input: ChatRequest): Promise<string> {
  const res = await post<{ response: string }>("/api/avatar/chat", input, 30);
  return res.response;
}
