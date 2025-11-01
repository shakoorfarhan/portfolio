import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import Groq from "groq-sdk";
import { enforceRateLimit } from "@/lib/rateLimiter";


export async function POST(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = await enforceRateLimit(`ai:cover-letter:${sess.userId}`, {
      limit: 5,
      window: 60,
    });
    if (!rate.success) {
      const response = NextResponse.json(
        { error: "Too many cover letter requests. Please try again shortly." },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }

    const body = await request.json();
    const { jobPosting, region, candidate, personalInfo, jobContext } = body ?? {};

    if (!jobPosting || !region) {
      return NextResponse.json({
        error: "Job posting and region are required"
      }, { status: 400 });
    }

    // Get user's profile information
    const user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: true
      }
    });

    if (!user) {
      return NextResponse.json({
        error: "User not found"
      }, { status: 404 });
    }

    const userProfile = user.profile;
    const candidateProfile = {
      ...(candidate ?? {}),
      ...(personalInfo ?? {}),
    };
    const candidateName =
      candidateProfile.fullName ||
      [candidateProfile.firstName, candidateProfile.lastName].filter(Boolean).join(" ") ||
      user.name ||
      user.email;
    const candidateEmail = candidateProfile.email || user.email;
    const candidatePhone = candidateProfile.phone || "";
    const candidateLocation = candidateProfile.location || userProfile?.location || "";
    const candidateHeadline = candidateProfile.headline || userProfile?.headline || "";
    const candidateSummary = candidateProfile.summary || userProfile?.summary || "";
    const candidateSkills: string[] =
      Array.isArray(candidateProfile.skills) && candidateProfile.skills.length
        ? candidateProfile.skills
        : Array.isArray(userProfile?.skills)
          ? userProfile?.skills
          : [];
    const candidateLinks =
      Array.isArray(candidateProfile.links) && candidateProfile.links.length
        ? candidateProfile.links
        : [
            ...(candidateProfile.linkedinUrl || userProfile?.linkedinUrl
              ? [{ label: "LinkedIn", url: candidateProfile.linkedinUrl || userProfile?.linkedinUrl }]
              : []),
            ...(candidateProfile.portfolioUrl || userProfile?.portfolioUrl
              ? [{ label: "Portfolio", url: candidateProfile.portfolioUrl || userProfile?.portfolioUrl }]
              : []),
            ...(candidateProfile.githubUrl || userProfile?.githubUrl
              ? [{ label: "GitHub", url: candidateProfile.githubUrl || userProfile?.githubUrl }]
              : []),
          ];

    const contactLines = [
      candidateEmail ? `Email: ${candidateEmail}` : null,
      candidatePhone ? `Phone: ${candidatePhone}` : null,
      candidateLocation ? `Location: ${candidateLocation}` : null,
      candidateLinks.length
        ? `Links: ${candidateLinks.map((link: any) => `${link.label}: ${link.url}`).join(" | ")}`
        : null,
    ].filter(Boolean);

    const candidateContext = [
      `Name: ${candidateName}`,
      candidateHeadline ? `Headline: ${candidateHeadline}` : null,
      candidateSummary ? `Summary: ${candidateSummary}` : null,
      contactLines.length ? contactLines.join("\n") : null,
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
      jobContext?.status ? `Pipeline status: ${jobContext.status}` : null,
      jobContext?.matchScore ? `Match score: ${jobContext.matchScore}%` : null,
      jobContext?.improvementTips ? `Focus area: ${jobContext.improvementTips}` : null,
      jobContext?.loggedAt ? `Logged at: ${jobContext.loggedAt}` : null,
    ].filter(Boolean);
    const jobContextText = jobContextSegments.length
      ? jobContextSegments.join(" | ")
      : "Pipeline status: Not provided";
    // const provider = process.env.PROVIDER || "openai";
    const apiKey =
      process.env.GROQ_API_KEY;
    // const model =
    //   provider === "groq" ? "llama3-70b-8192" : "gpt-4o-mini";
    // const model = "llama-3.3-70b-versatile";
    const model = "llama-3.1-8b-instant";

    // const baseURL =
    //   provider === "groq"
    //     ? "https://api.groq.com/openai/v1"
    //     : "https://api.openai.com/v1";
    // Initialize OpenAI client lazily to avoid build-time env dependency
    if (!apiKey) {
      return NextResponse.json({ error: "OPENAI_API_KEY is not configured on the server" }, { status: 500 });
    }
    const groq = new Groq({ apiKey });

    // Generate tailored cover letter using OpenAI (with model fallback)
    let completion: any;
    let lastErr: any;
      try {
        completion = await groq.chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: `You are an expert career storyteller. Write concise, high-impact cover letters that stay true to the candidate's authentic experience. Every line must be grounded in the provided profile, resume, or job description. Reflect the target region's tone, avoid superlatives without evidence, and end with a clear call to action.`
            },
            {
              role: "user",
              content: `Write a tailored cover letter for the opportunity below.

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

The letter should sound like the candidate, reference relevant achievements, and connect their skills to the role's priorities. Keep it to three short paragraphs plus a closing line, avoid fluff, and do not include salutations or explanations outside the letter itself.`
          }
        ],
          temperature: 0.6,
          max_tokens: 900,
        });
        // break; // success
      } catch (err: any) {
        lastErr = err;
        if (String(err?.message || err).includes("does not exist") || String(err?.status || "") === "404") {
          // continue;
        }
        throw err;
      }
    if (!completion) {
      return NextResponse.json({ error: "Failed to generate tailored cover letter", details: String(lastErr?.message || lastErr) }, { status: 500 });
    }

    const tailoredCoverLetter = completion.choices[0]?.message?.content;

    if (!tailoredCoverLetter) {
      return NextResponse.json({
        error: "Failed to generate tailored cover letter"
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      tailoredCoverLetter,
      message: "Tailored cover letter generated successfully"
    });

  } catch (err: any) {
    console.error("TAILORED_COVER_LETTER_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to generate tailored cover letter", details: err.message },
      { status: 500 }
    );
  }
}
