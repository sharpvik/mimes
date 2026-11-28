import { connection } from "next/server";
import * as data from "@/lib/data";
import { getFile } from "@/lib/storage";

// Streams a project's logo out of the private bucket. URLs carry the object's
// name (?v=), so a new logo gets a new URL and these can be cached for good.
export async function GET(_: Request, { params }: RouteContext<"/api/logos/[projectId]">) {
  await connection();
  const { projectId } = await params;
  const key = await data.getLogoKey(projectId);
  const file = key && (await getFile(key));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.body), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
