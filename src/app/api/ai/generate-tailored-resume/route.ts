import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import Groq from "groq-sdk";
import { createRequire } from "module";
import { enforceRateLimit } from "@/lib/rateLimiter";
import { getObjectBuffer } from "@/lib/storage";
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
    const body = await request.json();
    const { jobPosting, region, candidate, jobContext } = body ?? {};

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
    const resumeKey = user?.profile?.defaultResume?.s3Key;

    if (resumeKey) {
      try {
        const buffer = await getObjectBuffer(resumeKey);
        const looksPdf = resumeKey.toLowerCase().endsWith(".pdf");

        if (looksPdf) {
          try {
            const parsed = await pdfParse(buffer);
            resumeContent = parsed?.text || buffer.toString("utf-8");
          } catch (parseErr) {
            console.warn("PDF_PARSE_FALLBACK:", parseErr);
            resumeContent = buffer.toString("utf-8");
          }
        } else {
          resumeContent = buffer.toString("utf-8");
        }
      } catch (err) {
        console.error("Error fetching resume from S3:", err);
        resumeContent = "Error fetching original resume content.";
      }
    } else {
      resumeContent = "No resume uploaded for this user.";
    }

    const candidateProfile = candidate ?? {};
    const userProfile = user?.profile;
    const fallbackName = user?.name || user?.email || "Candidate";
    const candidateName =
      candidateProfile.fullName ||
      [candidateProfile.firstName, candidateProfile.lastName].filter(Boolean).join(" ") ||
      fallbackName;
    const candidateHeadline =
      candidateProfile.headline ||
      userProfile?.headline ||
      "";
    const candidateSummary =
      candidateProfile.summary ||
      userProfile?.summary ||
      "";
    const candidateLocation =
      candidateProfile.location ||
      userProfile?.location ||
      "";
    const candidateEmail = candidateProfile.email || user?.email || "";
    const candidatePhone = candidateProfile.phone || "";
    const candidateSkills: string[] = Array.isArray(candidateProfile.skills) && candidateProfile.skills.length
      ? candidateProfile.skills
      : Array.isArray(userProfile?.skills)
        ? userProfile?.skills
        : [];
    const candidateLinks =
      Array.isArray(candidateProfile.links) && candidateProfile.links.length
        ? candidateProfile.links
        : [
            ...(userProfile?.linkedinUrl ? [{ label: "LinkedIn", url: userProfile.linkedinUrl }] : []),
            ...(userProfile?.portfolioUrl ? [{ label: "Portfolio", url: userProfile?.portfolioUrl }] : []),
            ...(userProfile?.githubUrl ? [{ label: "GitHub", url: userProfile?.githubUrl }] : []),
          ];
    const contactSegments = [
      candidateEmail ? `Email: ${candidateEmail}` : null,
      candidatePhone ? `Phone: ${candidatePhone}` : null,
      candidateLocation ? `Location: ${candidateLocation}` : null,
      candidateLinks.length
        ? `Links: ${candidateLinks
            .map((link: any) => `${link.label}: ${link.url}`)
            .join(" | ")}`
        : null,
    ].filter(Boolean);

    const candidateContext = [
      `Name: ${candidateName}`,
      candidateHeadline ? `Headline: ${candidateHeadline}` : null,
      candidateSummary ? `Summary: ${candidateSummary}` : null,
      contactSegments.length ? contactSegments.join("\n") : null,
      candidateSkills.length ? `Key skills: ${candidateSkills.join(", ")}` : "Key skills: Not specified",
    ]
      .filter(Boolean)
      .join("\n");

    const jobRequirementsList: string[] = Array.isArray(jobPosting.requirements)
      ? jobPosting.requirements
      : jobPosting.requirements
        ? [jobPosting.requirements]
        : [];
    const jobRequirementsText = jobRequirementsList.length
      ? jobRequirementsList.join(", ")
      : "Not specified";
    const jobDescription = jobPosting.description || "Not provided";
    const jobContextSegments = [
      jobContext?.status ? `Status: ${jobContext.status}` : null,
      jobContext?.matchScore ? `Match score: ${jobContext.matchScore}%` : null,
      jobContext?.improvementTips ? `Improvement focus: ${jobContext.improvementTips}` : null,
      jobContext?.loggedAt ? `Logged at: ${jobContext.loggedAt}` : null,
      jobContext?.location ? `Candidate selected region: ${jobContext.location}` : null,
    ].filter(Boolean);
    const jobContextText = jobContextSegments.length
      ? jobContextSegments.join(" | ")
      : "Status: Not provided";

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
    try {
      completion = await groq.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content: `You are an expert resume editor. Tailor the candidate's existing material for the provided job while preserving a professional resume structure, ATS readability, and factual experience. Use only information supplied in the profile, base resume, or job posting. Keep bullets concise, data-driven, and region-aware. Never invent new roles, companies, or achievements. Do not add commentary or instructions.`
          },
          {
            role: "user",
            content: `Tailor the resume for this opportunity.

JOB POSTING:
Title: ${jobPosting.title}
Company: ${jobPosting.company}
Location: ${jobPosting.location || "Not specified"}
Description: ${jobDescription}
Requirements: ${jobRequirementsText}
Additional context: ${jobContextText}

TARGET REGION: ${region}

CANDIDATE PROFILE:
${candidateContext}

BASE RESUME:
${resumeContent}

Return only the updated resume content. Keep the existing section order where possible (e.g., Summary, Experience, Skills, Education). Use crisp bullet points, omit generic filler, and avoid any preamble or closing notes.`
          }
        ],
        temperature: 0.5,
        max_tokens: 1200,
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
