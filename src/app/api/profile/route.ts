import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ✅ Parse JSON body
    const body = await req.json();

    const {
      avatarUrl,
      headline,
      summary,
      location,
      linkedinUrl,
      githubUrl,
      portfolioUrl,
      email,
      skills,
      projects = [],
      blogs = [],
      recommendations = [],
      resumeKey,
    } = body;

    // Normalize skills array
    const skillsArray = Array.isArray(skills)
      ? skills
      : typeof skills === "string"
        ? skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    // If a resume key exists, create Resume record
    let resumeId: string | null = null;
    if (resumeKey) {
      const resume = await db.resume.create({
        data: {
          userId: sess.userId,
          title: "Default Resume",
          s3Key: resumeKey,
        },
      });

      await db.userProfile.update({
        where: { userId: sess.userId },
        data: { defaultResumeId: resume.id }, // fix: use resume.id, not newResume
      });

      resumeId = resume.id;
    }

    // Upsert user profile
    const profile = await db.userProfile.upsert({
      where: { userId: sess.userId },
      update: {
        avatarUrl,
        headline,
        summary,
        location,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        skills: skillsArray,
        defaultResumeId: resumeId ?? undefined,
      },
      create: {
        userId: sess.userId,
        avatarUrl,
        headline,
        summary,
        location,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        skills: skillsArray,
        defaultResumeId: resumeId ?? undefined,
      },
    });

    // Replace related entities
    if (projects.length) {
      await db.project.deleteMany({ where: { profileId: profile.id } });
      await db.project.createMany({
        data: projects.slice(0, 5).map((p: any) => ({
          profileId: profile.id,
          title: p.title,
          description: p.description,
          link: p.link,
          thumbnail: p.thumbnail,
        })),
      });
    }

    if (blogs.length) {
      await db.blog.deleteMany({ where: { profileId: profile.id } });
      await db.blog.createMany({
        data: blogs.slice(0, 5).map((b: any) => ({
          profileId: profile.id,
          url: b.url,
        })),
      });
    }

    if (recommendations.length) {
      await db.recommendation.deleteMany({ where: { profileId: profile.id } });
      await db.recommendation.createMany({
        data: recommendations.slice(0, 5).map((r: any) => ({
          profileId: profile.id,
          authorName: r.authorName,
          authorTitle: r.authorTitle,
          authorImage: r.authorImage,
          content: r.content,
        })),
      });
    }

    return NextResponse.json({ success: true, profile, redirect: "/dashboard" });
  } catch (err: any) {
    console.error("PROFILE_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to save profile", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}