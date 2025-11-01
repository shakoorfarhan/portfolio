import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

let pdfParse: any;
try {
  const pdfParseModule = require("pdf-parse");
  pdfParse = pdfParseModule.default ?? pdfParseModule;
  if (typeof pdfParse !== "function") {
    console.error("pdf-parse module contents:", pdfParseModule);
    throw new Error("pdf-parse did not export a function");
  }
  console.log("✅ pdfParse successfully initialized");
} catch (err) {
  console.error("❌ Failed to import pdf-parse:", err);
  throw err;
}

const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "us-east-1",
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
});

export async function POST(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const resumeId = typeof body?.resumeId === "string" ? body.resumeId : undefined;
    const resumeKeyOverride = typeof body?.key === "string" ? body.key : undefined;

    // Fetch user and default resume
    const user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: {
          include: {
            defaultResume: true,
          },
        },
      },
    });

    let resumeKey: string | null = resumeKeyOverride ?? null;

    if (!resumeKey && resumeId) {
      const resume = await db.resume.findUnique({
        where: { id: resumeId },
      });
      resumeKey = resume?.s3Key ?? null;
    } else if (!resumeKey) {
      resumeKey = user?.profile?.defaultResume?.s3Key ?? null;
    }

    if (!resumeKey) {
      return NextResponse.json({ error: "No resume found for this user" }, { status: 404 });
    }

    if (!process.env.AWS_BUCKET_NAME) {
      return NextResponse.json({ error: "Storage bucket not configured" }, { status: 500 });
    }

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: resumeKey,
    });

    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 120 });

    // Download resume and extract text
    const fileRes = await fetch(signedUrl);
    if (!fileRes.ok) {
      throw new Error(`Failed to fetch resume from storage (status ${fileRes.status})`);
    }
    const contentType = fileRes.headers.get("content-type");
    let resumeContent = "";

    if (contentType?.includes("application/pdf")) {
      const buffer = Buffer.from(await fileRes.arrayBuffer());
      const parsed = await pdfParse(buffer);
      resumeContent = parsed.text;
    } else {
      resumeContent = await fileRes.text();
    }

    return NextResponse.json({
      success: true,
      text: resumeContent,
    });
  } catch (err: any) {
    console.error("RESUME_TEXT_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to extract resume text", details: err.message },
      { status: 500 }
    );
  }
}
