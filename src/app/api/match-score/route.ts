import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import Groq from "groq-sdk";

export async function POST(request: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { jobDescription, jobSkills, userSkills, resumeText } = body;

    if (!jobDescription || !resumeText) {
      return NextResponse.json(
        { error: "Missing job description or resume" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GROQ_API_KEY" },
        { status: 500 }
      );
    }

    const groq = new Groq({ apiKey });

    const prompt = `
You are an expert technical recruiter AI.

Evaluate how well the candidate matches the given job description based on:
- Skill overlap
- Keyword relevance
- Experience similarity
- Overall fit for the role

Return ONLY a **valid JSON object** (no markdown formatting, no code fences) with these fields:
{
  "matchScore": number (0–100),
  "justification": string,
  "improvementTips": string
}
Where:
- "justification" summarizes why the candidate is a good fit.
- "improvementTips" provides 1–2 short actionable ways to improve alignment (e.g., “Add Node.js experience”, “Highlight CI/CD projects”).

JOB DESCRIPTION:
${jobDescription}

JOB REQUIRED SKILLS:
${(jobSkills || []).join(", ")}

CANDIDATE RESUME:
${resumeText}

CANDIDATE SELF-REPORTED SKILLS:
${(userSkills || []).join(", ")}
`;

    const completion = await groq.chat.completions.create({
    //   model: "llama-3.3-70b-versatile",
    model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content:
            "Return a raw JSON object only. Do not include markdown, code fences, or commentary.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      max_tokens: 300,
    });

    let text = completion.choices[0]?.message?.content?.trim() || "{}";

    // 🧹 Remove markdown fences if the model adds them anyway
    if (text.startsWith("```")) {
      text = text.replace(/^```[a-z]*\n?/, "").replace(/```$/, "").trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      console.error("❌ Invalid model output:", text);
      return NextResponse.json(
        {
          error: "Failed to calculate match score",
          details: "Model returned invalid JSON",
          raw: text,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      matchScore: parsed.matchScore ?? 0,
      justification: parsed.justification ?? "",
      improvementTips: parsed.improvementTips ?? ""
    });
  } catch (err: any) {
    console.error("MATCH_SCORE_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to calculate match score", details: err.message },
      { status: 500 }
    );
  }
}