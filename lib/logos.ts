import "server-only";
import * as data from "./data";
import { sniffImage, type ImageFormat } from "./images";
import { deleteFile, putFile } from "./storage";

// Project logos live in the `files` bucket. The browser crops them to a
// 512px square before upload (components/app/LogoPicker.tsx); this side only
// accepts the raster images lib/images.ts recognises.

const MAX_BYTES = 1024 * 1024;

/** The logo from a form, if one was picked. Returns an error message for a bad file. */
export async function readLogo(form: FormData, field = "logo"): Promise<{ bytes?: Uint8Array; error?: string; format?: ImageFormat }> {
  const file = form.get(field);
  if (!(file instanceof File) || file.size === 0) return {};
  if (file.size > MAX_BYTES) return { error: "That image is over 1 MB. Try a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffImage(bytes);
  if (!format) return { error: "Use a PNG, JPEG or WebP image." };
  return { bytes, format };
}

export async function saveLogo(projectId: string, logo: { bytes?: Uint8Array; format?: ImageFormat }) {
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
