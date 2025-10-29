import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const REGION = process.env.AWS_REGION;
const ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const BUCKET = process.env.AWS_BUCKET_NAME;

if (!REGION || !ACCESS_KEY_ID || !SECRET_ACCESS_KEY || !BUCKET) {
  console.warn(
    "⚠️ Missing AWS S3 configuration. Ensure AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_BUCKET_NAME are set."
  );
}

const clients = new Map<string, S3Client>();
let learnedRegion: string | null = null;

function resolveRegion(regionOverride?: string): string {
  if (regionOverride) return regionOverride;
  if (REGION) return REGION;
  if (learnedRegion) return learnedRegion;
  return "us-east-1";
}

function getClient(regionOverride?: string): S3Client {
  const regionToUse = resolveRegion(regionOverride);
  if (!clients.has(regionToUse)) {
    clients.set(
      regionToUse,
      new S3Client({
        region: regionToUse,
        credentials:
          ACCESS_KEY_ID && SECRET_ACCESS_KEY
            ? { accessKeyId: ACCESS_KEY_ID, secretAccessKey: SECRET_ACCESS_KEY }
            : undefined,
      })
    );
  }
  return clients.get(regionToUse)!;
}

function extractRegionFromError(error: unknown): string | undefined {
  const err = error as S3ServiceException & { Endpoint?: string; endpoint?: string; Region?: string };
  if (typeof err?.Region === "string") {
    return err.Region;
  }
  const metadataRegion = (err as any)?.$metadata?.attemptedRegion;
  if (typeof metadataRegion === "string") {
    return metadataRegion;
  }
  const endpoint = err?.Endpoint || err?.endpoint;
  if (typeof endpoint === "string") {
    const match = endpoint.match(/s3[.-]([a-z0-9-]+)\.amazonaws\.com/i);
    if (match?.[1]) {
      return match[1];
    }
  }
  return undefined;
}

async function sendWithRegionRetry<T extends PutObjectCommand | GetObjectCommand>(
  command: T
): Promise<void> {
  let attemptedRegion: string | undefined;
  try {
    await getClient().send(command);
  } catch (error) {
    const region = extractRegionFromError(error);
    if (region && region !== attemptedRegion) {
      learnedRegion = region;
      attemptedRegion = region;
      // Retry once with the hinted region.
      await getClient(region).send(command);
      return;
    }
    throw error;
  }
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
  await sendWithRegionRetry(command);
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

  try {
    return await getSignedUrl(getClient(), command, { expiresIn: expiresInSeconds });
  } catch (error) {
    const region = extractRegionFromError(error);
    if (region) {
      learnedRegion = region;
      return getSignedUrl(getClient(region), command, { expiresIn: expiresInSeconds });
    }
    throw error;
  }
}

export function getS3Bucket(): string {
  if (!BUCKET) {
    throw new Error("AWS bucket is not configured.");
  }
  return BUCKET;
}
