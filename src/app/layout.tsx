export const metadata = { title: 'Career MVP' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
        <div style={{ maxWidth: 900, margin: '2rem auto' }}>{children}</div>
      </body>
    </html>
  );
}