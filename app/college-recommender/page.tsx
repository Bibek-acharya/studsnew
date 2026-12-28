import CollegeRecommenderPage from "@/components/college-recommender/CollegeRecommenderPage";
import { getPrefill } from "@/components/college-recommender/getPrefill";

export default async function CollegeRecommenderRoute({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [prefill, { view }] = await Promise.all([getPrefill(), searchParams]);
  return <CollegeRecommenderPage prefill={prefill} openShortlist={view === "shortlist"} />;
}
