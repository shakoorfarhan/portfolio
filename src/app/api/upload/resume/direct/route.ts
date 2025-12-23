import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

const s3 = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const key = `resumes/${sess.userId}/${Date.now()}-${(file as File).name || randomUUID()}`;

    const command = new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME!,
      Key: key,
      Body: Buffer.from(arrayBuffer),
      ContentType: (file as File).type || "application/pdf",
    });

    await s3.send(command);

    return NextResponse.json({ key });
  } catch (err: any) {
    console.error("RESUME_DIRECT_UPLOAD_ERROR", err);
    return NextResponse.json(
      { error: "Failed to upload resume", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}
