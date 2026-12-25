import { ImageResponse } from "next/og";
import { loadResource } from "./data";

export const alt = "Studsphere study resource";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const loaded = await loadResource(category, slug);
  const title = loaded?.resource.title ?? "Study resources";
  const label = loaded?.category.label ?? "Study Resources";
  const detail = loaded
    ? [loaded.resource.level, loaded.resource.faculty, loaded.resource.subject]
        .filter(Boolean)
        .join(" · ")
    : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0000ff",
          color: "white",
          padding: 72,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 700, opacity: 0.85 }}>
          {`Studsphere · ${label}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>
            {title.length > 90 ? `${title.slice(0, 87)}...` : title}
          </div>
          {detail && <div style={{ fontSize: 32, opacity: 0.85 }}>{detail}</div>}
        </div>
        <div style={{ fontSize: 26, opacity: 0.8 }}>studsphere.com</div>
      </div>
    ),
    size,
  );
}
