"use client";

export default function PortfolioExportNavbar() {
  return (
    <div
      style={{
        width: "100%",
        padding: "16px 20px",
        boxSizing: "border-box",
        borderBottom: "1px solid #e2e8f0",
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", color: "#2563eb", fontWeight: 700 }}>
        <span style={{ fontSize: "20px" }}>🚀</span>
        <span style={{ color: "#0f172a" }}>JobPilot Portfolio</span>
      </div>
      <div style={{ display: "inline-flex", gap: "8px", alignItems: "center" }}>
        <span style={{ fontSize: "13px", color: "#475569" }}>Public preview</span>
      </div>
    </div>
  );
}
