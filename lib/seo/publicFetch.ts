const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/**
 * A public API record for page metadata, or null on any failure. Metadata must
 * never take a page down, so errors and slow responses collapse to null and the
 * caller falls back to a generic title.
 */
export async function fetchPublicRecord(
  path: string,
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Record<string, unknown> };
    return json?.data && typeof json.data === "object" ? json.data : null;
  } catch {
    return null;
  }
}

/** First non-empty string among the given keys, trimmed and length-capped. */
export function pickText(
  record: Record<string, unknown> | null,
  keys: string[],
  max = 160,
): string {
  if (!record) return "";
  for (const key of keys) {
    const v = record[key];
    if (typeof v === "string" && v.trim()) {
      return v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
    }
  }
  return "";
}
