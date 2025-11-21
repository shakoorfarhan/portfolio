import { NextResponse, headers } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import {
  getS3Bucket,
  getSignedObjectUrl,
  uploadStringToS3,
} from "@/lib/storage";
import { getRedis } from "@/lib/redis";
import { randomBytes } from "crypto";
import { enforceRateLimit } from "@/lib/rateLimiter";

const DAY_IN_SECONDS = 60 * 60 * 24;
const SHARE_PREFIX = "portfolio-share";

function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type ExportData = {
  fullName: string;
  headline: string | null;
  summary: string | null;
  location: string | null;
  avatarUrl: string | null;
  skills: string[];
  resumeUrl: string | null;
  projects: { name: string; summary: string; link?: string | null }[];
  recommendations: { author: string; title?: string | null; content: string }[];
  blogs: { title: string; link: string }[];
  contactEmail: string;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
};

function buildHtml(payload: ExportData): string {
  const {
    fullName,
    headline,
    summary,
    location,
    avatarUrl,
    skills,
    resumeUrl,
    projects,
    recommendations,
    blogs,
    contactEmail,
    linkedinUrl,
    githubUrl,
  } = payload;

  const avatar =
    avatarUrl && avatarUrl.startsWith("http")
      ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(
          fullName
        )}" class="hero__avatar" />`
      : "";

  const skillsHtml = skills.length
    ? skills
        .map(
          (skill) => `<span class="chip">${escapeHtml(skill.trim())}</span>`
        )
        .join("")
    : `<span class="chip chip--muted">Add skills from your dashboard to showcase them here.</span>`;

  const projectsHtml = projects.length
    ? projects
        .map(
          (project) => `<article class="card">
            <h3>${escapeHtml(project.name)}</h3>
            <p>${escapeHtml(project.summary)}</p>
            ${
              project.link
                ? `<a class="card__link" href="${escapeHtml(
                    project.link
                  )}" target="_blank" rel="noopener noreferrer">View project</a>`
                : ""
            }
          </article>`
        )
        .join("")
    : `<p class="placeholder">Add projects from your dashboard to populate this section.</p>`;

  const recommendationsHtml = recommendations.length
    ? recommendations
        .map(
          (rec) => `<blockquote class="quote">
            <p>“${escapeHtml(rec.content)}”</p>
            <footer>
              <strong>${escapeHtml(rec.author)}</strong>
              ${
                rec.title
                  ? `<span class="quote__title">${escapeHtml(rec.title)}</span>`
                  : ""
              }
            </footer>
          </blockquote>`
        )
        .join("")
    : `<p class="placeholder">Recommendations saved in JobPilot will appear here automatically.</p>`;

  const blogHtml = blogs.length
    ? blogs
        .map(
          (blog) => `<li>
            <a href="${escapeHtml(
              blog.link
            )}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(blog.title)}
            </a>
          </li>`
        )
        .join("")
    : `<li class="placeholder">Attach published writing from the dashboard to feature it here.</li>`;

  const linksHtml = [
    linkedinUrl
      ? `<a class="icon icon--linkedin" href="${escapeHtml(
          linkedinUrl
        )}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`
      : "",
    githubUrl
      ? `<a class="icon icon--github" href="${escapeHtml(
          githubUrl
        )}" target="_blank" rel="noopener noreferrer">GitHub</a>`
      : "",
    `<a class="icon icon--email" href="mailto:${escapeHtml(
      contactEmail
    )}">Email</a>`,
  ]
    .filter(Boolean)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(fullName)} · Portfolio Preview</title>
    <style>
      :root {
        color-scheme: light;
        font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f8fafc;
      }
      body {
        margin: 0;
        background: linear-gradient(180deg, #f8fafc 0%, #eef2ff 80%);
        color: #0f172a;
      }
      .page {
        padding: 48px 20px 80px;
        max-width: 960px;
        margin: 0 auto;
      }
      .hero {
        background: #fff;
        padding: 48px 32px;
        border-radius: 32px;
        box-shadow: 0 28px 70px rgba(15, 23, 42, 0.12);
        text-align: center;
        margin-bottom: 40px;
      }
      .hero__avatar {
        width: 112px;
        height: 112px;
        border-radius: 50%;
        object-fit: cover;
        border: 4px solid rgba(37, 99, 235, 0.12);
        box-shadow: 0 18px 40px rgba(37, 99, 235, 0.2);
        margin-bottom: 24px;
      }
      h1 {
        font-size: clamp(2.1rem, 4vw, 2.8rem);
        margin: 0 0 8px;
        letter-spacing: -0.01em;
      }
      .hero__headline {
        margin: 0;
        color: #2563eb;
        font-weight: 600;
      }
      .hero__summary {
        margin: 20px auto 0;
        max-width: 620px;
        color: #475569;
        line-height: 1.65;
        font-size: 1.05rem;
      }
      .hero__meta {
        margin-top: 16px;
        color: #64748b;
        font-weight: 500;
      }
      .section {
        background: #fff;
        border-radius: 28px;
        padding: 32px;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.08);
        margin-bottom: 32px;
      }
      .section h2 {
        margin: 0 0 16px;
        font-size: 1.4rem;
      }
      .chip-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        padding: 0.45rem 1rem;
        border-radius: 999px;
        background: rgba(37, 99, 235, 0.1);
        color: #1d4ed8;
        font-weight: 600;
        font-size: 0.9rem;
      }
      .chip--muted {
        background: rgba(148, 163, 184, 0.18);
        color: #475569;
      }
      .resume-actions {
        display: inline-flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0.8rem 1.6rem;
        border-radius: 999px;
        background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
        color: #fff;
        text-decoration: none;
        font-weight: 700;
        box-shadow: 0 18px 40px rgba(37, 99, 235, 0.24);
      }
      .card-grid {
        display: grid;
        gap: 1.4rem;
      }
      @media (min-width: 720px) {
        .card-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .card {
        border-radius: 18px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        padding: 1.5rem;
        background: linear-gradient(180deg, rgba(248, 250, 252, 0.9) 0%, #fff 60%);
        box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
        display: grid;
        gap: 0.8rem;
      }
      .card h3 {
        margin: 0;
        font-size: 1.1rem;
      }
      .card p {
        margin: 0;
        color: #475569;
        line-height: 1.6;
      }
      .card__link {
        font-weight: 600;
        color: #2563eb;
        text-decoration: none;
      }
      .card__link:hover {
        text-decoration: underline;
      }
      .quote-list {
        display: grid;
        gap: 1.2rem;
      }
      .quote {
        margin: 0;
        padding: 1.4rem 1.6rem;
        border-radius: 18px;
        background: rgba(37, 99, 235, 0.06);
        border: 1px solid rgba(37, 99, 235, 0.15);
      }
      .quote p {
        margin: 0 0 0.9rem;
        line-height: 1.6;
        color: #1e293b;
      }
      .quote footer {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        font-size: 0.9rem;
        color: #475569;
      }
      .quote__title {
        color: #64748b;
        font-weight: 500;
      }
      .article-list {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 0.8rem;
      }
      .article-list a {
        color: #2563eb;
        text-decoration: none;
        font-weight: 600;
      }
      .article-list a:hover {
        text-decoration: underline;
      }
      .placeholder {
        margin: 0;
        color: #94a3b8;
        font-style: italic;
      }
      .contact {
        display: grid;
        gap: 0.6rem;
        color: #475569;
      }
      .contact a {
        color: #2563eb;
        text-decoration: none;
        font-weight: 600;
      }
      .icon-row {
        display: flex;
        gap: 1rem;
        justify-content: center;
        flex-wrap: wrap;
        margin-top: 1.5rem;
      }
      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0.75rem 1.2rem;
        border-radius: 999px;
        text-decoration: none;
        font-weight: 600;
        color: #fff;
      }
      .icon--linkedin {
        background: #0a66c2;
      }
      .icon--github {
        background: #111827;
      }
      .icon--email {
        background: #2563eb;
      }
      footer {
        text-align: center;
        margin-top: 3rem;
        color: #94a3b8;
        font-size: 0.9rem;
      }
      .topbar {
        position: sticky;
        top: 0;
        z-index: 10;
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
        box-shadow: 0 6px 14px rgba(15, 23, 42, 0.04);
      }
      .topbar__inner {
        max-width: 920px;
        margin: 0 auto;
        padding: 12px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .topbar__brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-weight: 700;
        color: #0f172a;
      }
      .topbar__logo {
        font-size: 20px;
      }
      .topbar__meta {
        font-size: 13px;
        color: #475569;
      }
      @media (max-width: 640px) {
        .page {
          padding: 40px 16px 64px;
        }
        .section {
          padding: 24px 22px;
        }
        .hero {
          padding: 40px 24px;
        }
      }
    </style>
  </head>
  <body>
    <header class="topbar">
      <div class="topbar__inner">
        <div class="topbar__brand">
          <span class="topbar__logo">🚀</span>
          <span>JobPilot Portfolio</span>
        </div>
        <div class="topbar__meta">Generated preview</div>
      </div>
    </header>
    <main class="page">
      <header class="hero">
        ${avatar}
        <h1>${escapeHtml(fullName)}</h1>
        ${
          headline
            ? `<p class="hero__headline">${escapeHtml(headline)}</p>`
            : ""
        }
        ${
          summary
            ? `<p class="hero__summary">${escapeHtml(summary)}</p>`
            : ""
        }
        ${
          location
            ? `<p class="hero__meta">${escapeHtml(location)}</p>`
            : ""
        }
      </header>

      <section class="section">
        <h2>Skills</h2>
        <div class="chip-row">${skillsHtml}</div>
      </section>

      <section class="section">
        <h2>Resume</h2>
        ${
          resumeUrl
            ? `<div class="resume-actions">
                <a class="button" href="${escapeHtml(
                  resumeUrl
                )}" target="_blank" rel="noopener noreferrer">Download resume</a>
              </div>
              <p class="contact">This is the candidate’s current resume, hosted securely for your review.</p>`
            : `<p class="placeholder">Upload a default resume to JobPilot so it can be shared from this view.</p>`
        }
      </section>

      <section class="section">
        <h2>Projects</h2>
        <div class="card-grid">${projectsHtml}</div>
      </section>

      <section class="section">
        <h2>Recommendations</h2>
        <div class="quote-list">${recommendationsHtml}</div>
      </section>

      <section class="section">
        <h2>Articles & Writing</h2>
        <ul class="article-list">
          ${blogHtml}
        </ul>
      </section>

      <section class="section">
        <h2>Contact</h2>
        <div class="contact">
          <span>Email: <a href="mailto:${escapeHtml(
            contactEmail
          )}">${escapeHtml(contactEmail)}</a></span>
          ${
            location
              ? `<span>Based in: ${escapeHtml(location)}</span>`
              : ""
          }
        </div>
        <div class="icon-row">
          ${linksHtml}
        </div>
      </section>

      <footer>
        Generated from JobPilot portfolio preview.
      </footer>
    </main>
  </body>
</html>`;
}

export async function POST() {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = await enforceRateLimit(`portfolio:export:${session.userId}`, {
      limit: 5,
      window: 300,
    });
    if (!rate.success) {
      const response = NextResponse.json(
        { error: "You are exporting too frequently. Please wait before trying again." },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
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
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const profile = user.profile;
    const skills = profile?.skills?.length ? profile.skills : [];
    const projects =
      profile?.projects?.map((project) => ({
        name: project.title ?? "Untitled project",
        summary:
          project.description ??
          "Add a description to this project in JobPilot to showcase the impact.",
        link: project.link,
      })) ?? [];
    const recommendations =
      profile?.recommendations?.map((rec) => ({
        author: rec.authorName,
        title: rec.authorTitle,
        content: rec.content,
      })) ?? [];
    const blogs =
      profile?.blogs?.map((blog, index) => ({
        title: `Published article ${index + 1}`,
        link: blog.url,
      })) ?? [];

    const resumeKey =
      profile?.defaultResume?.s3Key ||
      (user.resumes.length > 0 ? user.resumes[0].s3Key : null);

    let resumeUrl: string | null = null;

    if (resumeKey) {
      try {
        resumeUrl = await getSignedObjectUrl(resumeKey, DAY_IN_SECONDS * 7);
      } catch (err) {
        console.warn("PORTFOLIO_EXPORT_RESUME_URL_ERROR", err);
      }
    }

    const html = buildHtml({
      fullName: user.name ?? user.email,
      headline: profile?.headline ?? null,
      summary: profile?.summary ?? null,
      location: profile?.location ?? null,
      avatarUrl: profile?.avatarUrl ?? null,
      skills,
      resumeUrl,
      projects,
      recommendations,
      blogs,
      contactEmail: user.email,
      linkedinUrl: profile?.linkedinUrl ?? null,
      githubUrl: profile?.githubUrl ?? null,
    });

    const exportKey = `portfolio-previews/${session.userId}/portfolio-${Date.now()}.html`;
    await uploadStringToS3(exportKey, html, "text/html; charset=utf-8");

    const signedUrl = await getSignedObjectUrl(exportKey, DAY_IN_SECONDS);

    let publicUrl: string | undefined;
    try {
      const bucket = getS3Bucket();
      const region = process.env.AWS_REGION || "us-east-1";
      publicUrl =
        region === "us-east-1"
          ? `https://${bucket}.s3.amazonaws.com/${exportKey}`
          : `https://${bucket}.s3.${region}.amazonaws.com/${exportKey}`;
    } catch (err) {
      // Ignore public URL errors; signed URL will still be returned.
    }

    let shareId: string | undefined;
    let shareUrl: string | undefined;
    let sharePath: string | undefined;

    try {
      const redis = await getRedis();
      shareId = randomBytes(8).toString("hex");
      sharePath = `/share/${shareId}`;
      await redis.setex(`${SHARE_PREFIX}:${shareId}`, DAY_IN_SECONDS, exportKey);

      const headerList = headers();
      const origin =
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.APP_URL ||
        headerList.get("origin") ||
        "";

      if (origin) {
        shareUrl = new URL(sharePath, origin).toString();
      } else {
        shareUrl = sharePath;
      }
    } catch (err) {
      console.warn("PORTFOLIO_EXPORT_SHARE_LINK_ERROR", err);
    }

    return NextResponse.json({
      key: exportKey,
      signedUrl,
      publicUrl,
      shareId,
      sharePath,
      shareUrl,
      expiresInHours: DAY_IN_SECONDS / 3600,
    });
  } catch (err) {
    console.error("PORTFOLIO_EXPORT_ERROR", err);
    return NextResponse.json(
      { error: "Failed to export portfolio." },
      { status: 500 }
    );
  }
}
