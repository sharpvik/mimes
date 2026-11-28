import "server-only";
import { randomUUID } from "node:crypto";
import type OpenAI from "openai";
import * as data from "./data";
import { sniffImage } from "./images";
import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from "./limits";
import { deleteFile, getFile, putFile } from "./storage";

// Images the founder shows personas: designs, mockups, packaging, pages. The
// browser scales each one down and re-encodes it before upload
// (components/app/upload-image.ts); it's stored in the `files` bucket as soon
// as it's picked and claimed by the message or panel question it's sent with.
// Personas see them as data URLs, so nothing about them is stored at OpenAI.

export { MAX_IMAGES } from "./limits";
const MAX_SIDE = 4096;

export async function saveAttachment(projectId: string, form: FormData): Promise<{ image?: data.ImageView; error?: string }> {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Pick an image first." };
  if (file.size > MAX_IMAGE_BYTES) return { error: `That image is over ${MAX_IMAGE_MB} MB. Try a smaller one.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffImage(bytes);
  if (!format) return { error: "Use a PNG, JPEG or WebP image." };
  // Only used to lay out thumbnails before they load.
  const side = (k: string) => Math.min(MAX_SIDE, Math.max(1, Math.round(Number(form.get(k)) || 1)));
  const key = `attachments/${projectId}/${randomUUID()}.${format.ext}`;
  await putFile(key, bytes, format.type);
  const row = await data.addAttachment(projectId, { key, content_type: format.type, width: side("width"), height: side("height") });
  return { image: data.imageView(row) };
}

/** Removes images picked and never sent, from any project. */
export async function deleteAbandonedAttachments() {
  try {
    await Promise.all((await data.deleteAbandonedAttachments()).map(deleteFile));
  } catch (e) {
    console.error("abandoned attachment cleanup failed", e);
  }
}

/** The images as model input. One missing from the bucket is left out rather than failing the reply. */
export async function imageParts(images: data.AttachmentRow[]): Promise<OpenAI.Responses.ResponseInputImage[]> {
  const files = await Promise.all(images.map((a) => getFile(a.key)));
  return files.flatMap((f, i) =>
    f ? [{ type: "input_image" as const, detail: "auto" as const, image_url: `data:${images[i].content_type};base64,${Buffer.from(f.body).toString("base64")}` }] : [],
  );
}

/** "an image", "3 images". */
export const imagesPhrase = (n: number) => (n === 1 ? "an image" : `${n} images`);
