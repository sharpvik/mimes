import { connection } from "next/server";
import * as data from "@/lib/data";
import { getFile } from "@/lib/storage";

// Streams an image attached to a message out of the private bucket. An
// attachment never changes once stored, so these can be cached for good.
export async function GET(_: Request, { params }: RouteContext<"/api/attachments/[id]">) {
  await connection();
  const { id } = await params;
  const a = await data.getAttachment(id);
  const file = a && (await getFile(a.key));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file.body), {
    headers: { "Content-Type": a.content_type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
