import CompareCollegesPage from "@/components/compare-colleges/CompareCollegesPage";
import { loadPopularComparisons } from "@/components/compare-colleges/compareData";

export const revalidate = 300;

export default async function CompareCollegesRoute() {
  const initialPopular = await loadPopularComparisons().catch(() => undefined);
  return <CompareCollegesPage initialPopular={initialPopular} />;
}
