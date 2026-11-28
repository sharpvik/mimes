"use client";

import { uploadImageAction } from "@/app/actions";
import type { ChatImage } from "@/components/ds/chat";
import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from "@/lib/limits";

// The model reads images at up to 2048px on the long side, so anything bigger
// is scaled down here, and re-encoded as WebP (JPEG where the browser can't),
// before it's uploaded. This also turns HEIC, GIF or AVIF into something the
// server accepts.
const SIDE = 2048;
const QUALITY = 0.9;
const UNREADABLE = "We couldn't read that image. Try a PNG or JPEG.";

const encode = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, QUALITY));

async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, SIDE / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, width, height);
  img.close();
  let blob = await encode(canvas, "image/webp");
  if (blob?.type !== "image/webp") {
    // JPEG has no transparency: put the image on white rather than black.
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    blob = await encode(canvas, "image/jpeg");
  }
  if (!blob) throw new Error("encode failed");
  return { blob, width, height };
}

/** Uploads one image for a message in this project. Rejects with a message fit to show. */
export async function uploadImage(projectId: string, file: File): Promise<ChatImage> {
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`That image is over ${MAX_IMAGE_MB} MB. Try a smaller one.`);
  let shrunk: Awaited<ReturnType<typeof shrink>>;
  try {
    shrunk = await shrink(file);
  } catch {
    throw new Error(UNREADABLE);
  }
  const form = new FormData();
  form.set("image", shrunk.blob, shrunk.blob.type === "image/webp" ? "image.webp" : "image.jpg");
  form.set("width", String(shrunk.width));
  form.set("height", String(shrunk.height));
  const res = await uploadImageAction(projectId, form).catch(() => ({ image: undefined, error: undefined }));
  if (!res.image) throw new Error(res.error ?? "We couldn't upload that image. Try again.");
  return res.image;
}
