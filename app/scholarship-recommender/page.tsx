import { getPrefill } from "@/components/college-recommender/getPrefill";
import ScholarshipRecommenderPage from "@/components/scholarship-recommender/ScholarshipRecommenderPage";
import { FIELDS } from "@/components/scholarship-recommender/steps";

export default async function ScholarshipRecommenderRoute({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [prefill, { view }] = await Promise.all([getPrefill(FIELDS), searchParams]);
  return <ScholarshipRecommenderPage prefill={prefill} openShortlist={view === "shortlist"} />;
}
