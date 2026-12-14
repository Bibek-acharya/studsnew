import { ImageResponse } from "next/og";

export const alt = "Studsphere Study Resources";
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
        <div style={{ fontSize: 32, fontWeight: 700, opacity: 0.85 }}>Studsphere</div>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>
          Study Smarter, Score Higher
        </div>
        <div style={{ fontSize: 34, opacity: 0.9 }}>
          Notes, past questions, model papers, syllabi, video lectures and mock tests
        </div>
      </div>
    ),
    size,
  );
}
