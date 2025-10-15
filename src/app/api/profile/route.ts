import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withCORS } from "@/lib/cors";

export async function OPTIONS() {
  return withCORS(new Response(null, { status: 204 }));
}

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      avatarUrl,
      headline,
      summary,
      location,
      linkedinUrl,
      githubUrl,
      portfolioUrl,
      skills,
      projects = [],
      blogs = [],
      recommendations = [],
      resumeKey,
      phone, 
    } = body;

    // Normalize skills input
    const skillsArray = Array.isArray(skills)
      ? skills
      : typeof skills === "string"
        ? skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    // --- Step 1: Update user info (phone etc.) ---
    await db.user.update({
      where: { id: sess.userId },
      data: {
        phone: phone || null, // now phone will be saved in User
      },
    });

    // --- Step 2: Ensure a profile always exists ---
    let profile = await db.userProfile.findUnique({
      where: { userId: sess.userId },
    });

    if (!profile) {
      profile = await db.userProfile.create({
        data: { userId: sess.userId },
      });
    }

    // --- Step 3: Handle resume (optional) ---
    let resumeId: string | null = null;
    if (resumeKey) {
      const resume = await db.resume.create({
        data: {
          userId: sess.userId,
          title: "Default Resume",
          s3Key: resumeKey,
        },
      });
      resumeId = resume.id;
    }

    // --- Step 4: Update profile details ---
    const updatedProfile = await db.userProfile.update({
      where: { userId: sess.userId },
      data: {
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

    // --- Step 5: Replace related items (projects, blogs, etc.) ---
    if (projects.length) {
      await db.project.deleteMany({ where: { profileId: updatedProfile.id } });
      await db.project.createMany({
        data: projects.slice(0, 5).map((p: any) => ({
          profileId: updatedProfile.id,
          title: p.title,
          description: p.description,
          link: p.link,
          thumbnail: p.thumbnail,
        })),
      });
    }

    if (blogs.length) {
      await db.blog.deleteMany({ where: { profileId: updatedProfile.id } });
      await db.blog.createMany({
        data: blogs.slice(0, 5).map((b: any) => ({
          profileId: updatedProfile.id,
          url: b.url,
        })),
      });
    }

    if (recommendations.length) {
      await db.recommendation.deleteMany({ where: { profileId: updatedProfile.id } });
      await db.recommendation.createMany({
        data: recommendations.slice(0, 5).map((r: any) => ({
          profileId: updatedProfile.id,
          authorName: r.authorName,
          authorTitle: r.authorTitle,
          authorImage: r.authorImage,
          content: r.content,
        })),
      });
    }

    return withCORS(
      NextResponse.json({
        success: true,
        profile: updatedProfile,
        redirect: "/dashboard",
      })
    );
  } catch (err: any) {
    console.error("PROFILE_ERROR:", err);
    return withCORS(
      NextResponse.json(
        { error: "Failed to save profile", details: String(err?.message ?? err) },
        { status: 500 }
      )
    );
  }
}