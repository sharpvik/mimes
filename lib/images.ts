import "server-only";

// Uploaded images are served back from our own origin, so only raster
// formats recognised by their first bytes are kept: nothing scriptable (SVG),
// and never on the browser's word for what the file is.

export type ImageFormat = { type: string; ext: string };

const FORMATS: (ImageFormat & { is: (b: Uint8Array) => boolean })[] = [
  { type: "image/webp", ext: "webp", is: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP" },
  { type: "image/png", ext: "png", is: (b) => b[0] === 0x89 && ascii(b, 1, 4) === "PNG" },
  { type: "image/jpeg", ext: "jpg", is: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

export function sniffImage(bytes: Uint8Array): ImageFormat | undefined {
  const f = FORMATS.find((x) => x.is(bytes));
  return f && { type: f.type, ext: f.ext };
}
