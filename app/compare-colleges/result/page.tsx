import Link from "next/link";
import { redirect } from "next/navigation";
import CollegeComparisonResultPage from "@/components/compare-colleges/CollegeComparisonResultPage";
import { loadComparison } from "@/components/compare-colleges/compareData";
import { ErrorState } from "@/components/ui/ErrorState";

export default async function CompareCollegesResultRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { college1, college2, college3 } = await searchParams;
  const ids = [...new Set([college1, college2, college3].map(Number))].filter((id) => Number.isInteger(id) && id !== 0);
  if (ids.length < 2) redirect("/compare-colleges");

  const colleges = await loadComparison(ids).catch((error) => {
    console.error("Failed to load comparison:", error);
    return null;
  });
  if (!colleges) {
    return (
      <div className="pb-20 text-center">
        <ErrorState error="We could not load this comparison. One of the colleges may have been removed." />
        <Link href="/compare-colleges" className="font-semibold text-brand-blue hover:underline">
          Choose colleges again
        </Link>
      </div>
    );
  }
  return <CollegeComparisonResultPage colleges={colleges} />;
}
