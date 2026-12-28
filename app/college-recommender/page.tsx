import { cookies } from "next/headers";
import CollegeRecommenderPage from "@/components/college-recommender/CollegeRecommenderPage";
import { fromProfile } from "@/components/college-recommender/steps";

async function getPrefill() {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return {};
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
    const res = await fetch(`${apiUrl}/api/v1/profile/recommendation-context`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return {};
    const { data } = await res.json();
    return fromProfile(data?.educationEntries ?? [], data?.preferences?.preferences?.fields);
  } catch {
    return {}; // The questions work without a profile.
  }
}

export default async function CollegeRecommenderRoute({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [prefill, { view }] = await Promise.all([getPrefill(), searchParams]);
  return <CollegeRecommenderPage prefill={prefill} openShortlist={view === "shortlist"} />;
}
