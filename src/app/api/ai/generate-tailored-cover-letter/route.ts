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
    const { jobPosting, region, personalInfo } = body;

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
    const modelCandidates = ["gpt-4o-mini", "gpt-4o"] as const;
    let completion: any;
    let lastErr: any;
    // for (const model of modelCandidates) {
      try {
        completion = await groq.chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: `You are an expert cover letter writer and career coach. Your task is to write a compelling, tailored cover letter for a specific job posting and region.

Guidelines:
1. Use a professional, engaging tone appropriate for the region
2. Address the hiring manager directly when possible
3. Highlight specific skills and experiences that match the job requirements
4. Show enthusiasm for the company and role
5. Include specific examples of achievements
6. Keep it concise (3-4 paragraphs)
7. Use industry-appropriate language and terminology
8. End with a strong call to action
9. Adapt cultural nuances for the target region (US, Canada, UK, etc.)

Structure:
- Opening: Express interest and mention how you found the position
- Body: Highlight relevant experience and skills with specific examples
- Closing: Express enthusiasm and request for an interview`
            },
            {
              role: "user",
              content: `Please write a tailored cover letter for the following job posting and region:

JOB POSTING:
Title: ${jobPosting.title}
Company: ${jobPosting.company}
Location: ${jobPosting.location}
Description: ${jobPosting.description}
Requirements: ${jobPosting.requirements?.join(', ') || 'Not specified'}

TARGET REGION: ${region}

CANDIDATE INFORMATION:
Name: ${personalInfo?.firstName || user.name || 'Candidate'} ${personalInfo?.lastName || ''}
Email: ${personalInfo?.email || user.email}
Phone: ${personalInfo?.phone || user.phone || 'Not provided'}
Location: ${personalInfo?.location || user.profile?.location || 'Not provided'}
LinkedIn: ${personalInfo?.linkedinUrl || user.profile?.linkedinUrl || 'Not provided'}
Portfolio: ${personalInfo?.portfolioUrl || user.profile?.portfolioUrl || 'Not provided'}
GitHub: ${personalInfo?.githubUrl || user.profile?.githubUrl || 'Not provided'}

SKILLS: ${user.profile?.skills?.join(', ') || 'Not specified'}

Please write a compelling cover letter that demonstrates how the candidate's background aligns with this specific role and company.`
            }
          ],
          temperature: 0.7,
          max_tokens: 1500,
        });
        // break; // success
      } catch (err: any) {
        lastErr = err;
        if (String(err?.message || err).includes("does not exist") || String(err?.status || "") === "404") {
          // continue;
        }
        throw err;
      }
    // }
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
