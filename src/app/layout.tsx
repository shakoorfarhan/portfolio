import type { CSSProperties } from "react";

export const metadata = { title: 'Career MVP' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const themeVars = {
    "--brand-primary": "#2563eb",
    "--brand-primary-dark": "#1d4ed8",
    "--brand-accent": "#7c3aed",
    "--brand-teal": "#0ea5e9",
    "--brand-surface": "#f8fafc",
    "--brand-slate": "#0f172a",
    "--brand-muted": "#64748b",
  } as CSSProperties;

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 45%, #fdf2ff 100%)",
          color: "var(--brand-slate)",
          ...themeVars,
        }}
      >
        <div style={{ maxWidth: "900px", margin: "2rem auto" }}>{children}</div>
      </body>
    </html>
  );
}
