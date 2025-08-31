import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { UserProfile } from "@/generated/prisma";

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { avatarUrl, headline, summary, location, skills, linkedinUrl, githubUrl, portfolioUrl, projects, blogs, recommendations } = body;

    const skillsArray = Array.isArray(skills)
      ? skills
      : typeof skills === "string"
      ? skills.split(",").map((s) => s.trim())
      : [];

    // 🔍 Check if profile exists
    const existing = await db.userProfile.findUnique({
      where: { userId: sess.userId },
    });

    let profile: UserProfile;
    if (existing) {
      // 📝 Update profile
      profile = await db.userProfile.update({
        where: { userId: sess.userId },
        data: {
          avatarUrl,
          headline,
          summary,
          location,
          skills: skillsArray,
          linkedinUrl,
          githubUrl,
          portfolioUrl,
        },
      });

      // replace projects
      if (projects) {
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

      // replace blogs
      if (blogs) {
        await db.blog.deleteMany({ where: { profileId: profile.id } });
        await db.blog.createMany({
          data: blogs.slice(0, 5).map((b: any) => ({
            profileId: profile.id,
            url: b.url,
          })),
        });
      }

      // replace recommendations
      if (recommendations) {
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

      return NextResponse.json({ success: true, profile });
    } else {
      // ✨ First-time profile creation
      profile = await db.userProfile.create({
        data: {
          userId: sess.userId,
          avatarUrl,
          headline,
          summary,
          location,
          skills: skillsArray,
          linkedinUrl,
          githubUrl,
          portfolioUrl,
        },
      });

      if (projects) {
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

      if (blogs) {
        await db.blog.createMany({
          data: blogs.slice(0, 5).map((b: any) => ({
            profileId: profile.id,
            url: b.url,
          })),
        });
      }

      if (recommendations) {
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
    }
  } catch (err: any) {
    console.error("PROFILE_ERROR:", err);
    return NextResponse.json(
      { error: "Failed to save profile", details: String(err?.message ?? err) },
      { status: 500 }
    );
  }
}