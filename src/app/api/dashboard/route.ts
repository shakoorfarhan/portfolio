import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch user with profile, resumes, applications, etc.
    const user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: {
          include: {
            projects: true,
            blogs: true,
            recommendations: true,
            defaultResume: true, // 👈 include linked default resume
          },
        },
        resumes: true, // 👈 fetch all resumes for this user
        Application: {
          include: {
            jobPosting: true,
          },
          orderBy: {
            appliedDate: "desc",
          },
        },
        jobApplicationsWizard: {
          include: {
            jobPosting: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        profile: user.profile,
        resumes: user.resumes, // 👈 include resumes in response
        applications: user.Application,
        wizards: user.jobApplicationsWizard,
      },
    });
  } catch (err: any) {
    console.error("DASHBOARD_ERROR:", err);
    return NextResponse.json(
      {
        error: "Failed to fetch dashboard data",
        details: String(err?.message ?? err),
      },
      { status: 500 }
    );
  }
}