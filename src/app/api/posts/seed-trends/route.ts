import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireActiveUser } from "@/lib/authz";
import {
  dbNotReadyResponse,
  ensureModelReady,
  isDbNotReadyError,
  modelNotReadyResponse,
} from "@/lib/dbNotReady";

// This endpoint seeds initial trend posts for demonstration
// Only accessible by admin users
export async function POST() {
  try {
    const { user } = await requireActiveUser();
    if (!ensureModelReady((db as any).post)) {
      return modelNotReadyResponse();
    }
    
    // Check if user is admin (you can adjust this logic)
    if (user.role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const trendPosts = [
      {
        content: "🚀 Tech job market is heating up! Remote positions in software engineering have increased by 35% this quarter. Companies are offering competitive packages to attract top talent.",
        type: "job_trend" as const,
        authorId: user.id,
      },
      {
        content: "💰 Salary insights: Senior developers in major tech hubs are seeing average salaries of $150K-$200K. Specialized roles like AI/ML engineers command even higher premiums.",
        type: "salary_trend" as const,
        authorId: user.id,
      },
      {
        content: "📊 Market trend: The demand for full-stack developers continues to grow, with React and Node.js being the most sought-after skills. Companies are prioritizing candidates with cloud experience (AWS, Azure, GCP).",
        type: "market_trend" as const,
        authorId: user.id,
      },
      {
        content: "💼 Job seekers tip: Tailor your resume for each application. Use keywords from the job description to improve your ATS score. Companies receive hundreds of applications - make yours stand out!",
        type: "job_trend" as const,
        authorId: user.id,
      },
      {
        content: "📈 Salary negotiation: Research shows that candidates who negotiate their salary can increase their offer by 10-20%. Always come prepared with market data and your value proposition.",
        type: "salary_trend" as const,
        authorId: user.id,
      },
    ];

    let created;
    try {
      created = await db.post.createMany({
        data: trendPosts,
      });
    } catch (err: any) {
      if (isDbNotReadyError(err)) {
        return dbNotReadyResponse();
      }
      throw err;
    }

    return NextResponse.json({
      message: `Created ${created.count} trend posts`,
      count: created.count,
    });
  } catch (error) {
    if (isDbNotReadyError(error)) {
      return dbNotReadyResponse();
    }
    console.error("Seed trends error:", error);
    return NextResponse.json(
      { error: "Failed to seed trend posts" },
      { status: 500 }
    );
  }
}
