import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withCORS } from "@/lib/cors";
import { createErrorResponse, parseRequestBody } from "@/lib/api-response";
import { invalidateUserSnapshots } from "@/lib/cache";
import { sendEmail } from "@/lib/email";
import { renderProfileReadyEmail } from "@/lib/emailTemplates";

const phoneRegex =
  /^(\+?\d{1,3})?[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{2,5}[-.\s]?\d{2,6}$/;

const optionalHttpUrl = (message: string) =>
  z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^https?:\/\//i.test(val), { message });

const projectSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(120, "Keep project titles under 120 characters"),
  description: z.string().trim().max(600, "Project description is too long").optional(),
  link: optionalHttpUrl("Project link must start with http:// or https://"),
  thumbnail: optionalHttpUrl(
    "Project thumbnail must start with http:// or https://"
  ),
});

const blogSchema = z.object({
  url: z.string().trim().url("Please enter a valid blog URL"),
});

const recommendationSchema = z.object({
  authorName: z.string().trim().min(1, "Author name is required").max(60, "Keep names under 60 characters"),
  authorTitle: z.string().trim().max(120, "Keep titles under 120 characters").optional(),
  authorImage: optionalHttpUrl(
    "Recommendation image must start with http:// or https://"
  ),
  content: z.string().trim().min(1, "Recommendation content is required").max(800, "Recommendation is too long"),
});

const profileSchema = z.object({
  avatarUrl: optionalHttpUrl("Avatar URL must start with http:// or https://"),
  headline: z
    .string()
    .trim()
    .min(1, "Name / Headline is required")
    .max(120, "Headline must be 120 characters or less")
    .refine((value) => !/[<>]/.test(value), {
      message: "Headline should not include HTML tags",
    }),
  summary: z
    .string()
    .trim()
    .max(1500, "Summary must be 1500 characters or less")
    .refine((value) => !/[<>]/.test(value), {
      message: "Summary should not include HTML tags",
    })
    .optional(),
  location: z
    .string()
    .trim()
    .max(120, "Location looks too long")
    .refine((value) => !/[<>]/.test(value), {
      message: "Location should not include HTML tags",
    })
    .optional(),
  linkedinUrl: optionalHttpUrl("LinkedIn URL must start with http:// or https://"),
  githubUrl: optionalHttpUrl("GitHub URL must start with http:// or https://"),
  portfolioUrl: optionalHttpUrl(
    "Portfolio URL must start with http:// or https://"
  ),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill cannot be empty")
        .max(60, "Keep skills under 60 characters")
        .refine((value) => !/[<>]/.test(value), {
          message: "Skill should not include HTML tags",
        })
    )
    .min(4, "At least 4 skills required")
    .max(20, "Limit skills to 20 entries"),
  projects: z
    .array(projectSchema)
    .max(5, "You can add up to 5 projects")
    .optional()
    .default([]),
  blogs: z
    .array(blogSchema)
    .max(5, "You can save up to 5 blog links")
    .optional()
    .default([]),
  recommendations: z
    .array(recommendationSchema)
    .max(5, "You can add up to 5 recommendations")
    .optional()
    .default([]),
  resumeKey: z.string().trim().nullable().optional(),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(30, "Phone number is too long")
    .regex(phoneRegex, "Invalid phone number format"),
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .email("Invalid email format")
    .transform((value) => value.toLowerCase()),
});

type ProfilePayload = z.infer<typeof profileSchema>;

function isProfileComplete(profile: {
  headline?: string | null;
  location?: string | null;
  skills?: string[] | null;
  defaultResumeId?: string | null;
}): boolean {
  const skills = Array.isArray(profile.skills)
    ? profile.skills.filter((skill) => typeof skill === "string" && skill.trim().length > 0)
    : [];
  const hasHeadline = Boolean(profile.headline && profile.headline.trim().length > 0);
  const hasLocation = Boolean(profile.location && profile.location.trim().length > 0);
  const hasResume = Boolean(profile.defaultResumeId);
  return hasHeadline && hasLocation && skills.length >= 4 && hasResume;
}

export async function OPTIONS() {
  return withCORS(new Response(null, { status: 204 }));
}

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return withCORS(
        createErrorResponse(401, "Unauthorized", { code: "unauthorized" })
      );
    }

    const parsed = await parseRequestBody(req, profileSchema);
    if (!parsed.success) {
      return withCORS(parsed.response);
    }

    const {
      avatarUrl,
      headline,
      summary,
      location,
      linkedinUrl,
      githubUrl,
      portfolioUrl,
      skills,
      projects,
      blogs,
      recommendations,
      resumeKey,
      phone,
      email,
    }: ProfilePayload = parsed.data;

    // Ensure email uniqueness if it is being updated
    const normalizedEmail = email.trim().toLowerCase();
    const existingUserWithEmail = await db.user.findFirst({
      where: {
        email: normalizedEmail,
        NOT: { id: sess.userId },
      },
      select: { id: true },
    });

    if (existingUserWithEmail) {
      return withCORS(
        createErrorResponse(409, "Email already in use", {
          code: "email_conflict",
          details: {
            fieldErrors: {
              email: ["That email address is already connected to another account."],
            },
          },
        })
      );
    }

    // --- Step 1: Update user info (phone etc.) ---
    const updatedUser = await db.user.update({
      where: { id: sess.userId },
      data: {
        phone: phone || null,
        email: normalizedEmail,
      },
      select: { id: true, name: true, email: true },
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

    const wasComplete = isProfileComplete(profile);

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
        avatarUrl: avatarUrl || null,
        headline,
        summary,
        location,
        linkedinUrl: linkedinUrl || null,
        githubUrl: githubUrl || null,
        portfolioUrl: portfolioUrl || null,
        skills,
        defaultResumeId: resumeId ?? undefined,
        email: normalizedEmail,
      },
    });

    // --- Step 5: Replace related items (projects, blogs, etc.) ---
    await db.project.deleteMany({ where: { profileId: updatedProfile.id } });
    if (projects.length) {
      await db.project.createMany({
        data: projects.map((p) => ({
          profileId: updatedProfile.id,
          title: p.title,
          description: p.description?.trim() || null,
          link: p.link?.trim() || null,
          thumbnail: p.thumbnail?.trim() || null,
        })),
      });
    }

    await db.blog.deleteMany({ where: { profileId: updatedProfile.id } });
    if (blogs.length) {
      await db.blog.createMany({
        data: blogs.map((b) => ({
          profileId: updatedProfile.id,
          url: b.url.trim(),
        })),
      });
    }

    await db.recommendation.deleteMany({ where: { profileId: updatedProfile.id } });
    if (recommendations.length) {
      await db.recommendation.createMany({
        data: recommendations.map((r) => ({
          profileId: updatedProfile.id,
          authorName: r.authorName,
          authorTitle: r.authorTitle?.trim() || null,
          authorImage: r.authorImage?.trim() || null,
          content: r.content.trim(),
        })),
      });
    }

    await invalidateUserSnapshots(sess.userId);

    const isCompleteNow = isProfileComplete(updatedProfile);
    if (isCompleteNow && !wasComplete) {
      const appUrlBase = process.env.APP_URL && process.env.APP_URL.trim().length > 0
        ? process.env.APP_URL.trim().replace(/\/$/, "")
        : undefined;
      try {
        await sendEmail(
          updatedUser.email,
          "Your JobPilot profile is ready",
          renderProfileReadyEmail({
            name: updatedUser.name,
            dashboardUrl: appUrlBase ? `${appUrlBase}/dashboard` : undefined,
          })
        );
      } catch (emailErr) {
        console.error("PROFILE_READY_EMAIL_ERROR:", emailErr);
      }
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
      createErrorResponse(500, "Failed to save profile", {
        code: "server_error",
        details: { message: String(err?.message ?? err) },
      })
    );
  }
}
