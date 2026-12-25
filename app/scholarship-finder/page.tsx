import ScholarshipFinderPage from "@/components/scholarship-finder/ScholarshipFinderPage";
import type { ScholarshipItem } from "@/services/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function fetchScholarships(): Promise<ScholarshipItem[] | undefined> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/education/scholarships?limit=100&sort=newest`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return undefined;
    return (await res.json())?.data?.scholarships;
  } catch {
    return undefined;
  }
}

export default async function ScholarshipProviderPage() {
  return <ScholarshipFinderPage initialItems={await fetchScholarships()} />;
}
