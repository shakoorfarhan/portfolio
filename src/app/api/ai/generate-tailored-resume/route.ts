import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import Groq from "groq-sdk";
import fs from "fs";
import os from "os";
import path from "path";
import { createRequire } from "module";
import { enforceRateLimit } from "@/lib/rateLimiter";
const require = createRequire(import.meta.url);

let pdfParse: any;
try {
  const pdfParseModule = require("pdf-parse");

  // Some builds expose function directly, others under `.default`
  pdfParse = pdfParseModule.default ?? pdfParseModule;
  if (typeof pdfParse !== "function") {
    console.error("pdf-parse module contents:", pdfParseModule);
    throw new Error("pdf-parse did not export a function");
  }

  console.log("✅ pdfParse successfully resolved as function");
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

    const rate = await enforceRateLimit(`ai:resume:${sess.userId}`, {
      limit: 5,
      window: 60,
    });
    if (!rate.success) {
      const response = NextResponse.json(
        { error: "Too many tailored resume requests. Please try again shortly." },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }
    const baseUrl = process.env.APP_URL || "http://localhost:3000";

    const body = await request.json();
    const { jobPosting, region, resumeId } = body;

    if (!jobPosting || !region) {
      return NextResponse.json({
        error: "Job posting and region are required"
      }, { status: 400 });
    }

    // Get user's default resume and profile
    const user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: {
          include: {
            defaultResume: true
          }
        }
      }
    });
    let resumeContent = "";
    try {
      // Get signed URL just like frontend does
      if (user?.profile?.defaultResume?.s3Key) {
        console.log("✅ baseUrl:", baseUrl);
        console.log("✅ s3Key:", user?.profile?.defaultResume?.s3Key);

        const response = await fetch(`${baseUrl}/api/resume/view`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: user.profile.defaultResume.s3Key }),
        });
        console.log("✅ resume/view status:", response.status);
        const data = await response.json();
        console.log("✅ resume/view response:", data);

        if (data?.url) {
          const resumeResponse = await fetch(data.url);

          // If it's PDF, convert to text; otherwise, read plain text
          const contentType = resumeResponse.headers.get("content-type");
          if (contentType?.includes("application/pdf")) {
            const buffer = Buffer.from(await resumeResponse.arrayBuffer());
            const data = await pdfParse(buffer);
            resumeContent = data.text;
          } else {
            resumeContent = await resumeResponse.text();
          }
        } else {
          console.warn("Signed URL not returned from /api/resume/view");
          resumeContent = "Resume file could not be retrieved.";
        }
      } else {
        resumeContent = "No resume uploaded for this user.";
      }
    } catch (err) {
      console.error("Error fetching resume from S3:", err);
      resumeContent = "Error fetching original resume content.";
    }
    // Initialize OpenAI client lazily to avoid build-time env dependency
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY is not configured on the server" }, { status: 500 });
    }
    const groq = new Groq({ apiKey });

    // Generate tailored resume using OpenAI (with model fallback)
    let completion: any;
    let lastErr: any;
    // const model = "llama-3.3-70b-versatile";
    const model = "llama-3.1-8b-instant";
    // for (const model of modelCandidates) {
    try {
      completion = await groq.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content: `You are an expert resume writer and career coach. Your task is to tailor a resume for a specific job posting and region. 

Guidelines:
1. Maintain the original structure and format
2. Emphasize relevant skills and experiences for the target role
3. Use industry-specific keywords from the job description
4. Adapt language and terminology for the target region (US, Canada, UK, etc.)
5. Quantify achievements where possible
6. Ensure ATS compatibility
7. Keep the resume concise and impactful

Return the tailored resume in the same format as the original.`
          },
          {
            role: "user",
            content: `Please tailor this resume for the following job posting and region:

JOB POSTING:
Title: ${jobPosting.title}
Company: ${jobPosting.company}
Location: ${jobPosting.location}
Description: ${jobPosting.description}
Requirements: ${jobPosting.requirements?.join(', ') || 'Not specified'}

TARGET REGION: ${region}

ORIGINAL RESUME:
${resumeContent}

Please provide a tailored version that highlights relevant experience and uses region-appropriate terminology.`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });
      // break; // success
    } catch (err: any) {
      lastErr = err;
      // If model missing (404) or not available, try next
      if (String(err?.message || err).includes("does not exist") || String(err?.status || "") === "404") {
        // continue;
      }
      // Other errors should surface
      throw err;
    }
    // }
    if (!completion) {
      return NextResponse.json({ error: "Failed to generate tailored resume", details: String(lastErr?.message || lastErr) }, { status: 500 });
    }

    const tailoredResume = completion.choices[0]?.message?.content;

    if (!tailoredResume) {
      return NextResponse.json({
        error: "Failed to generate tailored resume"
      }, { status: 500 });
    }

    // Save the tailored resume to database
    const tailoredResumeRecord = await db.resume.create({
      data: {
        userId: sess.userId,
        title: `Tailored Resume - ${jobPosting.title} (${region})`,
        s3Key: `tailored-resumes/${sess.userId}/${Date.now()}-${jobPosting.title.replace(/[^a-zA-Z0-9]/g, '-')}.pdf`,
        // Note: In production, you'd upload the generated resume to S3
      }
    });

    return NextResponse.json({
      success: true,
      tailoredResume,
      resumeId: tailoredResumeRecord.id,
      message: "Tailored resume generated successfully"
    });

  } catch (err: any) {
    console.error("TAILORED_RESUME_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to generate tailored resume", details: err.message },
      { status: 500 }
    );
  }
}
