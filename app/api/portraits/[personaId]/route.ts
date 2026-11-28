import { connection } from "next/server";
import * as data from "@/lib/data";
import { getFile } from "@/lib/storage";

// Streams a persona's portrait out of the private bucket. URLs carry the
// object's name (?v=), so a new portrait gets a new URL and these can be
// cached for good.
export async function GET(_: Request, { params }: RouteContext<"/api/portraits/[personaId]">) {
  await connection();
  const { personaId } = await params;
  const key = await data.getPortraitKey(personaId);
  const file = key && (await getFile(key));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.body), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
