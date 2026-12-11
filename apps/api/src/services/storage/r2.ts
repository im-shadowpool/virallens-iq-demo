import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../../lib/env";
import { HttpError } from "../../lib/errors";

let client: S3Client | undefined;

function r2(): S3Client {
  if (!env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    throw HttpError.notConfigured("File storage");
  }
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  });
  return client;
}

/** Keys are namespaced per user so a key can never be guessed into someone else's folder. */
export function storageKey(
  userId: string,
  documentId: string,
  versionId: string,
  filename: string,
) {
  const safe = filename.replace(/[^\w.-]+/g, "_").slice(-120) || "file";
  return `u/${userId}/d/${documentId}/v/${versionId}/${safe}`;
}

export async function putObject(key: string, body: Uint8Array, contentType: string) {
  await r2().send(
    new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, Body: body, ContentType: contentType }),
  );
}

export async function getObjectBytes(key: string): Promise<Uint8Array> {
  const res = await r2().send(new GetObjectCommand({ Bucket: env.R2_BUCKET, Key: key }));
  if (!res.Body) throw new Error("Stored file is empty");
  return res.Body.transformToByteArray();
}

/** Deletes objects in batches of 1000 (the S3 limit). Throws if any delete failed. */
export async function deleteObjects(keys: string[]) {
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    const res = await r2().send(
      new DeleteObjectsCommand({
        Bucket: env.R2_BUCKET,
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      }),
    );
    if (res.Errors?.length) {
      throw new Error(`Storage refused to delete ${res.Errors.length} object(s)`);
    }
  }
}

/** Short-lived link to view the original file, served as an attachment-safe download. */
export function signedDownloadUrl(key: string, filename: string, contentType: string) {
  return getSignedUrl(
    r2(),
    new GetObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      ResponseContentType: contentType,
      ResponseContentDisposition: `inline; filename="${filename.replace(/["\\\r\n]/g, "_")}"`,
    }),
    { expiresIn: 300 },
  );
}
