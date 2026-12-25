import { entityId } from "@/lib/seo/entityPath";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** Undefined on failure, so the client fetches as before. */
export async function fetchUniversity(segment: string): Promise<{ name?: string; location?: string } | undefined> {
  const id = entityId(segment);
  if (!/^\d+$/.test(id)) return undefined;
  try {
    const res = await fetch(`${API_BASE}/api/v1/universities/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return undefined;
    return (await res.json())?.data?.university;
  } catch {
    return undefined;
  }
}
