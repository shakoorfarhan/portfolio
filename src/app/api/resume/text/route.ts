import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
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

export async function POST(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const baseUrl = process.env.APP_URL || "http://localhost:3000";
    const { resumeId } = await request.json();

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

    let resumeKey: string | null = null;

    if (resumeId) {
      const resume = await db.resume.findUnique({
        where: { id: resumeId },
      });
      resumeKey = resume?.s3Key ?? null;
    } else {
      resumeKey = user?.profile?.defaultResume?.s3Key ?? null;
    }

    if (!resumeKey) {
      return NextResponse.json({ error: "No resume found for this user" }, { status: 404 });
    }

    // Get signed URL from /api/resume/view
    const presignedRes = await fetch(`${baseUrl}/api/resume/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: resumeKey }),
    });

    const presignedData = await presignedRes.json();
    if (!presignedData?.url) {
      return NextResponse.json({ error: "Failed to get signed URL" }, { status: 500 });
    }

    // Download resume and extract text
    const fileRes = await fetch(presignedData.url);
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