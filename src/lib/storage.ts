import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const REGION = process.env.AWS_REGION;
const ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const BUCKET =
  process.env.AWS_BUCKET_NAME_DOC_HUB ||
  process.env.AWS_BUCKET_NAME;

if (!REGION || !ACCESS_KEY_ID || !SECRET_ACCESS_KEY || !BUCKET) {
  console.warn(
    "⚠️ Missing AWS S3 configuration. Ensure AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_BUCKET_NAME (or AWS_BUCKET_NAME_DOC_HUB) are set."
  );
}

let client: S3Client | null = null;

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: REGION,
      credentials: ACCESS_KEY_ID && SECRET_ACCESS_KEY
        ? { accessKeyId: ACCESS_KEY_ID, secretAccessKey: SECRET_ACCESS_KEY }
        : undefined,
    });
  }
  return client;
}

export async function uploadStringToS3(
  key: string,
  body: string,
  contentType = "text/plain; charset=utf-8"
): Promise<void> {
  if (!BUCKET) {
    throw new Error("AWS bucket is not configured.");
  }
  const buffer = Buffer.from(body, "utf-8");
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  });
  await getClient().send(command);
}

export async function getSignedObjectUrl(
  key: string,
  expiresInSeconds = 120
): Promise<string> {
  if (!BUCKET) {
    throw new Error("AWS bucket is not configured.");
  }
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });

  return getSignedUrl(getClient(), command, { expiresIn: expiresInSeconds });
}

export function getS3Bucket(): string {
  if (!BUCKET) {
    throw new Error("AWS bucket is not configured.");
  }
  return BUCKET;
}
