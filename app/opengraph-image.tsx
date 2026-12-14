import { ImageResponse } from "next/og";

export const alt = "Studsphere — Connecting Students with Colleges & Opportunities";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 24,
          background: "#0000ff",
          color: "white",
          padding: 80,
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, opacity: 0.9 }}>Studsphere</div>
        <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.05 }}>
          Connecting students with colleges and opportunities
        </div>
        <div style={{ fontSize: 34, opacity: 0.9 }}>
          Colleges, scholarships, admissions and study resources in Nepal
        </div>
      </div>
    ),
    size,
  );
}
