import "server-only";
import { DeleteObjectCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// The Gagarin `files` bucket (gg deps add publishes FILES_*). It is private:
// the app reads objects with its key and serves them itself.

const globalForS3 = globalThis as unknown as { mimesS3?: S3Client };

function client(): S3Client {
  if (!globalForS3.mimesS3) {
    const { FILES_ENDPOINT, FILES_REGION, FILES_ACCESS_KEY_ID, FILES_SECRET_ACCESS_KEY } = process.env;
    if (!FILES_ENDPOINT || !FILES_ACCESS_KEY_ID || !FILES_SECRET_ACCESS_KEY) throw new Error("FILES_* is not set");
    globalForS3.mimesS3 = new S3Client({
      endpoint: FILES_ENDPOINT,
      region: FILES_REGION || "us-east-1",
      credentials: { accessKeyId: FILES_ACCESS_KEY_ID, secretAccessKey: FILES_SECRET_ACCESS_KEY },
      forcePathStyle: true,
    });
  }
  return globalForS3.mimesS3;
}

const bucket = () => {
  if (!process.env.FILES_BUCKET) throw new Error("FILES_BUCKET is not set");
  return process.env.FILES_BUCKET;
};

export async function putFile(key: string, body: Uint8Array, contentType: string) {
  await client().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }));
}

export async function getFile(key: string): Promise<{ body: Uint8Array; contentType: string } | undefined> {
  try {
    const res = await client().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
    if (!res.Body) return undefined;
    return { body: await res.Body.transformToByteArray(), contentType: res.ContentType || "application/octet-stream" };
  } catch (e) {
    if (e instanceof NoSuchKey) return undefined;
    throw e;
  }
}

/** Best effort: a leftover object costs a little storage, never correctness. */
export async function deleteFile(key: string) {
  try {
    await client().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
  } catch (e) {
    console.error("delete failed", key, e);
  }
}
