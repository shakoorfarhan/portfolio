import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CacheKeys, CacheTTL, getCachedJSON, setCachedJSON } from "@/lib/cache";

export async function GET() {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cacheKey = CacheKeys.dashboard(sess.userId);
    const cached = await getCachedJSON<any>(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Fetch user with profile, resumes, applications, etc.
    let user = await db.user.findUnique({
      where: { id: sess.userId },
      include: {
        profile: {
          include: {
            projects: true,
            blogs: true,
            recommendations: true,
            defaultResume: true,
          },
        },
        resumes: {
          orderBy: {
            createdAt: "desc",
          },
        },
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
        trackedJobs: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const defaultSkills = [
      "TypeScript",
      "React",
      "Next.js",
      "Node.js",
      "GraphQL",
      "PostgreSQL",
      "Docker",
      "AWS",
    ];

    const defaultProjects = [
      {
        title: "Sample Portfolio Case Study",
        description:
          "Describe a recent project here. Focus on the problem, the solution you shipped, and the impact it delivered.",
        link: null,
      },
      {
        title: "Automation Workflow Highlight",
        description:
          "Use this placeholder to explain how you automated a process or improved a workflow. Replace it with your own example.",
        link: null,
      },
      {
        title: "Collaboration Story",
        description:
          "Share a brief summary of a cross-team initiative. Mention your role, the partners involved, and the outcome.",
        link: null,
      },
    ];

    const defaultRecommendations = [
      {
        authorName: "Product Mentor",
        authorTitle: "Sample testimonial placeholder",
        authorImage: null,
        content:
          "Add a real recommendation from a colleague or manager to replace this example and build credibility.",
      },
      {
        authorName: "Hiring Partner",
        authorTitle: "Sample testimonial placeholder",
        authorImage: null,
        content:
          "Once you gather testimonials, they will surface here automatically for employers to review.",
      },
    ];

    const defaultBlogs = [
      {
        url: "https://example.com/your-article-link",
      },
      {
        url: "https://example.com/another-article-link",
      },
    ];

    // Ensure profile exists and seed defaults if necessary
    if (!user.profile) {
      await db.userProfile.create({
        data: {
          userId: user.id,
          headline: user.name ? `${user.name}'s profile` : "Product & Engineering Leader",
          summary:
            "Designs hiring and growth systems that keep teams shipping. Dedicated to bringing clarity to ambiguous roadmaps.",
          location: "Remote · Global",
          skills: defaultSkills,
        },
      });
    } else {
      const profile = user.profile;
      const needsSkillSeed = !profile.skills || profile.skills.length === 0;
      const updates: any = {};

      if (needsSkillSeed) {
        updates.skills = defaultSkills;
      }
      if (!profile.headline) {
        updates.headline = "Product & Engineering Leader";
      }
      if (!profile.summary) {
        updates.summary =
          "Designs hiring and growth systems that keep teams shipping. Dedicated to bringing clarity to ambiguous roadmaps.";
      }
      if (!profile.location) {
        updates.location = "Remote · Global";
      }

      if (Object.keys(updates).length > 0) {
        await db.userProfile.update({
          where: { id: profile.id },
          data: updates,
        });
      }

      if ((profile.projects?.length ?? 0) === 0) {
        await db.project.createMany({
          data: defaultProjects.map((proj) => ({
            profileId: profile.id,
            title: proj.title,
            description: proj.description,
            link: proj.link,
          })),
        });
      }

      if ((profile.recommendations?.length ?? 0) === 0) {
        await db.recommendation.createMany({
          data: defaultRecommendations.map((rec) => ({
            profileId: profile.id,
            authorName: rec.authorName,
            authorTitle: rec.authorTitle,
            authorImage: rec.authorImage,
            content: rec.content,
          })),
        });
      }

      if ((profile.blogs?.length ?? 0) === 0) {
        await db.blog.createMany({
          data: defaultBlogs.map((blog) => ({
            profileId: profile.id,
            url: blog.url,
          })),
        });
      }
    }

    // Re-fetch after potential seeding to include new data
    if (!user.profile || user.profile.projects.length === 0 || user.profile.recommendations.length === 0 || user.profile.blogs.length === 0 || (user.profile.skills?.length ?? 0) === 0) {
      user = await db.user.findUnique({
        where: { id: sess.userId },
        include: {
          profile: {
            include: {
              projects: true,
              blogs: true,
              recommendations: true,
              defaultResume: true,
            },
          },
          resumes: {
            orderBy: {
              createdAt: "desc",
            },
          },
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
          trackedJobs: true,
        },
      });

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
    }

    const [workflowsInMotion, resumesStored] = await Promise.all([
      db.jobApplicationWizard.count({ where: { userId: user.id } }),
      db.resume.count({ where: { userId: user.id } }),
    ]);

    const applicationsTracked = user.trackedJobs.length;
    const skillsSynced = user.profile?.skills?.length ?? 0;

    const payload = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        profile: user.profile,
        resumes: user.resumes,
        applications: user.Application,
        wizards: user.jobApplicationsWizard,
        trackedJobs: user.trackedJobs, // 👈 add this
      },
      metrics: {
        applicationsTracked,
        workflowsInMotion,
        skillsSynced,
        resumesStored,
      },
    };

    await setCachedJSON(cacheKey, payload, CacheTTL.userSnapshot);
    return NextResponse.json(payload);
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
