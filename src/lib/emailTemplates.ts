const JOBFLOW_ICON_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MiA3MiI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjNjM2NmYxIi8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjMjJkM2VlIi8+PC9saW5lYXJHcmFkaWVudD48ZmlsdGVyIGlkPSJzaGFkb3ciIHg9Ii0yMCUiIHk9Ii0yMCUiIHdpZHRoPSIxNDAlIiBoZWlnaHQ9IjE0MCUiPjxmZURyb3BTaGFkb3cgZHg9IjAiIGR5PSI0IiBzdGREZXZpYXRpb249IjYiIGZsb29kLWNvbG9yPSJyZ2JhKDc5LDcwLDIyOSwwLjQ1KSIvPjwvZmlsdGVyPjwvZGVmcz48cmVjdCB4PSI2IiB5PSI2IiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHJ4PSIxOCIgZmlsbD0idXJsKCNncmFkKSIgZmlsdGVyPSJ1cmwoI3NoYWRvdykiLz48cGF0aCBkPSJNMjggNDVjMi4zIDAgNC0xLjQgNC00VjI0aDZ2MTdjMCA2LjEtNC41IDEwLTEwIDEwLTEuNSAwLTMtLjMtNC4zLS45bDEuNS01Yy45LjYgMS44LjkgMi44Ljl6TTQyIDUxVjIxaDZjOCAwIDEzIDQuNCAxMyAxMi4yIDAgNy41LTQuNyAxMS44LTEyLjQgMTEuOGgtNC42djZ6IiBmaWxsPSIjZmZmIi8+PC9zdmc+";

type EmailShellOptions = {
  heading: string;
  previewText: string;
  bodyHtml: string;
  footerHtml?: string;
};

type OptionalString = string | null | undefined;

export type JobDigestEntry = {
  title: string;
  company?: OptionalString;
  region: string;
  location?: OptionalString;
  url?: OptionalString;
};

function escapeHtml(value: OptionalString): string {
  if (!value) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(url: OptionalString): string {
  if (!url) return "#";
  const trimmed = url.trim();

  if (!trimmed || trimmed.startsWith("#")) {
    return "#";
  }

  if (
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  try {
    const normalized = new URL(trimmed);
    return normalized.toString();
  } catch {
    if (trimmed.startsWith("//")) {
      return `https:${trimmed}`;
    }

    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }

    return `https://${trimmed}`;
  }
}

function renderEmailShell(options: EmailShellOptions): string {
  const { heading, previewText, bodyHtml, footerHtml } = options;
  const appUrlBase =
    process.env.APP_URL && process.env.APP_URL.trim().length > 0
      ? process.env.APP_URL.trim().replace(/\/$/, "")
      : "http://localhost:3000";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charSet="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f5fb;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#1f2937;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      ${escapeHtml(previewText)}
    </div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:32px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:20px;box-shadow:0 18px 45px rgba(15,23,42,0.12);overflow:hidden;border:1px solid #eef1ff;">
            <tr>
              <td style="padding:40px 32px 16px;text-align:center;background:linear-gradient(135deg,#eef2ff 0%,#f8fffe 100%);">
                <img src="${JOBFLOW_ICON_DATA_URL}" alt="JobPilot" width="72" height="72" style="display:block;margin:0 auto 20px;border-radius:18px;" />
                <h1 style="margin:0;font-size:24px;line-height:32px;color:#1f2937;font-weight:700;">${escapeHtml(
                  heading
                )}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 40px;background-color:#f9fafb;text-align:center;">
                ${
                  footerHtml ||
                  `<p style="margin:0;font-size:14px;line-height:20px;color:#6b7280;">You’re receiving this email because you’re part of JobPilot. <a href="${safeUrl(
                    `${appUrlBase}/settings`
                  )}" style="color:#4f46e5;font-weight:600;text-decoration:none;">Manage notifications</a></p>`
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderPasswordResetEmail(options: {
  name?: OptionalString;
  resetUrl: string;
}): string {
  const { name, resetUrl } = options;
  const greetingName = escapeHtml(name) || "there";
  const bodyHtml = `
    <div style="text-align:left;">
      <p style="margin:24px 0 16px;font-size:16px;line-height:26px;color:#1f2937;">Hi ${greetingName},</p>
      <p style="margin:0 0 20px;font-size:16px;line-height:26px;color:#374151;">We received a request to reset your JobPilot password. Click the button below to choose a new one — this link is valid for the next hour.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
        <tr>
          <td align="center" bgcolor="#4f46e5" style="border-radius:999px;">
            <a href="${safeUrl(
              resetUrl
            )}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">Reset password</a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#4b5563;">If you didn’t ask for this, you can safely ignore this email. Your account stays secure.</p>
      <p style="margin:24px 0 0;font-size:15px;line-height:24px;color:#4b5563;">– The JobPilot crew</p>
    </div>
  `;

  return renderEmailShell({
    heading: "Reset your JobPilot password",
    previewText: "Reset your JobPilot password in just a few clicks.",
    bodyHtml,
  });
}

export function renderJobDigestEmail(options: {
  name?: OptionalString;
  jobs: JobDigestEntry[];
  dashboardUrl: string;
  generatedAt: Date;
}): string {
  const { name, jobs, dashboardUrl, generatedAt } = options;
  const digestJobs = jobs.slice(0, 10);

  const uniqueRegions = Array.from(
    new Set(digestJobs.map((job) => job.region).filter(Boolean))
  );
  const regionSummary =
    uniqueRegions.length > 0
      ? uniqueRegions.map((region) => escapeHtml(region)).join(", ")
      : "new regions";

  const formattedTimestamp = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(generatedAt);

  const jobItems =
    digestJobs.length > 0
      ? digestJobs
          .map((job) => {
            const title = escapeHtml(job.title);
            const company = escapeHtml(job.company);
            const location = escapeHtml(job.location);
            const region = escapeHtml(job.region);
            const url = safeUrl(job.url || "#");

            const companyLine = company
              ? `<span style="color:#6b7280;">${company}</span>`
              : "";
            const locationLine = location
              ? `<span style="color:#4b5563;">${location}</span>`
              : "";

            return `
              <tr>
                <td style="padding:18px 0;border-bottom:1px solid #edf2f7;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                    <tr>
                      <td style="vertical-align:top;">
                        <a href="${url}" style="display:inline-block;font-size:16px;font-weight:600;color:#1f2937;text-decoration:none;">${title}</a>
                        <div style="margin-top:6px;font-size:14px;line-height:20px;">
                          ${companyLine}
                          ${companyLine && locationLine ? " &bull; " : ""}
                          ${locationLine}
                        </div>
                        <div style="margin-top:6px;font-size:13px;color:#4f46e5;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">${region}</div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td style="padding:24px 0;font-size:15px;color:#4b5563;">We didn't spot any fresh roles in the last run, but we'll keep searching and let you know.</td></tr>`;

  const greetingName = escapeHtml(name) || "there";

  const bodyHtml = `
    <div style="text-align:left;">
      <p style="margin:24px 0 16px;font-size:16px;line-height:26px;color:#1f2937;">Hi ${greetingName},</p>
      <p style="margin:0 0 16px;font-size:16px;line-height:26px;color:#374151;">Our latest crawl surfaced <strong style="color:#4f46e5;">${
        digestJobs.length
      } new roles</strong> across ${regionSummary}. Jump in and apply straight from your dashboard.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 36px;">
        <tr>
          <td align="center" bgcolor="#4f46e5" style="border-radius:999px;">
            <a href="${safeUrl(
              dashboardUrl
            )}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">Go to dashboard</a>
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        ${jobItems}
      </table>
      <p style="margin:32px 0 8px;font-size:13px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.12em;font-weight:600;">Run summary</p>
      <p style="margin:0;font-size:13px;color:#6b7280;">Generated on ${escapeHtml(
        formattedTimestamp
      )}</p>
      <p style="margin:24px 0 0;font-size:15px;line-height:24px;color:#4b5563;">Keep an eye out — we’ll ping you whenever we spot more roles that fit.</p>
      <p style="margin:16px 0 0;font-size:15px;line-height:24px;color:#4b5563;">– The JobPilot crew</p>
    </div>
  `;

  return renderEmailShell({
    heading: "Fresh JobPilot roles just landed",
    previewText: `${digestJobs.length} new roles across ${regionSummary}.`,
    bodyHtml,
  });
}

export function renderWelcomeEmail(options: { name?: OptionalString; dashboardUrl?: OptionalString }): string {
  const { name, dashboardUrl } = options;
  const greetingName = escapeHtml(name) || "there";
  const link = safeUrl(dashboardUrl || process.env.APP_URL || "http://localhost:3000/dashboard");

  const bodyHtml = `
    <div style="text-align:left;">
      <p style="margin:24px 0 16px;font-size:16px;line-height:26px;color:#1f2937;">Hi ${greetingName},</p>
      <p style="margin:0 0 18px;font-size:16px;line-height:26px;color:#374151;">Welcome to JobPilot! Your workspace is live and ready to track roles, keep documents organized, and surface the next outreach step.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 28px;width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:16px 20px;border-radius:18px;background:linear-gradient(135deg,rgba(37,99,235,0.12) 0%,rgba(124,58,237,0.12) 100%);">
            <ul style="margin:0;padding-left:18px;font-size:15px;line-height:24px;color:#1f2937;">
              <li style="margin-bottom:8px;">Add or import the roles you’re watching so reminders and analytics can get to work.</li>
              <li style="margin-bottom:8px;">Upload your resume and generate a tailored draft to test the AI workflow.</li>
              <li>Visit analytics after logging a few roles—it shows which skills and regions respond fastest.</li>
            </ul>
          </td>
        </tr>
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
        <tr>
          <td align="center" bgcolor="#4f46e5" style="border-radius:999px;">
            <a href="${link}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">Open your dashboard</a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 12px;font-size:15px;line-height:24px;color:#4b5563;">Keep your profile, resumes, and notes updated—the AI drafts and reminders build from there.</p>
      <p style="margin:24px 0 0;font-size:15px;line-height:24px;color:#4b5563;">We’re excited to build with you,<br />– The JobPilot crew</p>
    </div>
  `;

  return renderEmailShell({
    heading: "Welcome to JobPilot!",
    previewText: "Your JobPilot workspace is ready to track roles and outreach.",
    bodyHtml,
  });
}

export function renderProfileReadyEmail(options: { name?: OptionalString; dashboardUrl?: OptionalString }): string {
  const { name, dashboardUrl } = options;
  const greetingName = escapeHtml(name) || "there";
  const link = safeUrl(dashboardUrl || process.env.APP_URL || "http://localhost:3000/dashboard");

  const bodyHtml = `
    <div style="text-align:left;">
      <p style="margin:24px 0 16px;font-size:16px;line-height:26px;color:#1f2937;">Hi ${greetingName},</p>
      <p style="margin:0 0 18px;font-size:16px;line-height:26px;color:#374151;">Your JobPilot profile is synced. Resumes, skills, and links now inform every draft and analytics view.</p>
      <ul style="margin:0 0 20px;padding-left:18px;font-size:15px;line-height:24px;color:#4b5563;">
        <li>Generate a resume or cover letter from the dashboard using your latest information.</li>
        <li>Track a couple of roles and check analytics to see which regions react fastest.</li>
        <li>Set reminders so follow-ups happen automatically.</li>
      </ul>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
        <tr>
          <td align="center" bgcolor="#4f46e5" style="border-radius:999px;">
            <a href="${link}" style="display:inline-block;padding:14px 32px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">Jump back into JobPilot</a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:15px;line-height:24px;color:#4b5563;">Thanks for building your workspace—we’ll keep you posted as new automation features roll out.</p>
      <p style="margin:24px 0 0;font-size:15px;line-height:24px;color:#4b5563;">– The JobPilot crew</p>
    </div>
  `;

  return renderEmailShell({
    heading: "Your JobPilot profile is ready",
    previewText: "Documents and analytics now reflect the profile you just completed.",
    bodyHtml,
  });
}
