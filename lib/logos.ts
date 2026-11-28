import "server-only";
import * as data from "./data";
import { deleteFile, putFile } from "./storage";

// Project logos live in the `files` bucket. The browser crops them to a
// 512px square before upload (components/app/LogoPicker.tsx); this side only
// accepts raster images it can recognise, so nothing scriptable (SVG) is ever
// served back from our origin.

const MAX_BYTES = 1024 * 1024;

const FORMATS: { type: string; ext: string; is: (b: Uint8Array) => boolean }[] = [
  { type: "image/webp", ext: "webp", is: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP" },
  { type: "image/png", ext: "png", is: (b) => b[0] === 0x89 && ascii(b, 1, 4) === "PNG" },
  { type: "image/jpeg", ext: "jpg", is: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

/** The logo from a form, if one was picked. Returns an error message for a bad file. */
export async function readLogo(form: FormData, field = "logo"): Promise<{ bytes?: Uint8Array; error?: string; format?: (typeof FORMATS)[number] }> {
  const file = form.get(field);
  if (!(file instanceof File) || file.size === 0) return {};
  if (file.size > MAX_BYTES) return { error: "That image is over 1 MB. Try a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = FORMATS.find((f) => f.is(bytes));
  if (!format) return { error: "Use a PNG, JPEG or WebP image." };
  return { bytes, format };
}

export async function saveLogo(projectId: string, logo: { bytes?: Uint8Array; format?: (typeof FORMATS)[number] }) {
  if (!logo.bytes || !logo.format) return;
  const key = `logos/${projectId}/${Date.now()}.${logo.format.ext}`;
  await putFile(key, logo.bytes, logo.format.type);
  const old = await data.setProjectLogo(projectId, key);
  if (old) await deleteFile(old);
}

export async function removeLogo(projectId: string) {
  const old = await data.setProjectLogo(projectId, null);
  if (old) await deleteFile(old);
}

/** Served by app/api/logos; the object name in the query string busts caches when it changes. */
export const logoUrl = (p: { id: string; logo_key: string | null }) =>
  p.logo_key ? `/api/logos/${p.id}?v=${encodeURIComponent(p.logo_key.split("/").pop()!)}` : undefined;
