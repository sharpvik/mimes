import "server-only";
import OpenAI from "openai";
import * as data from "./data";
import { deleteFile, putFile } from "./storage";

// Persona portraits: generated with OpenAI's image API (OPENAI_API_KEY comes
// from the Gagarin `openai` external) and kept in the `files` bucket.

const MODEL = "gpt-image-2";
const CONCURRENCY = 3;

export const portraitsEnabled = () => !!process.env.OPENAI_API_KEY;

/** What the picture should show, built from whatever we know about the persona. Never their name. */
export function portraitPrompt(p: data.PersonaRow): string {
  const d = p.full_profile?.demographics;
  const age = d?.age ? `${d.age}-year-old` : "";
  const gender = d?.gender || (p.segment.segment_gender && p.segment.segment_gender !== "Mixed" ? p.segment.segment_gender : "");
  const who = [age, gender.toLowerCase(), d?.occupation || p.preview?.occupation || "person"].filter(Boolean).join(" ");
  const where = d?.location || p.preview?.location;
  return [
    `Candid portrait photograph of a ${who}${where ? ` in ${where}` : ""}, in their own everyday environment.`,
    "Warm natural light, soft background blur, head and shoulders, centered, looking at the camera with a relaxed, friendly expression.",
    "Realistic documentary photography, true-to-life skin texture, no retouching, no text, no logos, no watermark.",
  ].join(" ");
}

async function generateOne(projectId: string, personaId: string) {
  const p = await data.getPersona(projectId, personaId);
  if (!p) return;
  try {
    const openai = new OpenAI();
    const res = await openai.images.generate({
      model: MODEL,
      prompt: portraitPrompt(p),
      size: "1024x1024",
      quality: "low",
      output_format: "webp",
      output_compression: 80,
    });
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) throw new Error("No image came back");
    const key = `portraits/${p.id}/${Date.now()}.webp`;
    await putFile(key, Buffer.from(b64, "base64"), "image/webp");
    await data.savePortrait(p.id, key);
    if (p.portrait_key) await deleteFile(p.portrait_key);
  } catch (e) {
    console.error("portrait failed", personaId, e);
    const message = e instanceof OpenAI.APIError ? e.message : "Something went wrong. Try again.";
    await data.failPortrait(p.id, message);
  }
}

/** Generates portraits for the given personas, a few at a time. Callers mark them running first. */
export async function runPortraits(projectId: string, personaIds: string[]) {
  const queue = [...personaIds];
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) await generateOne(projectId, id);
    }),
  );
}
