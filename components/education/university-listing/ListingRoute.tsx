import type { Metadata } from "next";
import UniversityListing from "./UniversityListing";
import type { University } from "@/services/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export type ListingProps = { searchParams: Promise<{ page?: string }> };

const pageNumber = async (searchParams: ListingProps["searchParams"]) =>
  Math.max(1, Math.floor(Number((await searchParams).page)) || 1);

export async function universityListingMetadata(
  { searchParams }: ListingProps,
  path: string,
  title: string,
): Promise<Metadata> {
  const page = await pageNumber(searchParams);
  if (page === 1) return {};
  return { title: `${title} - Page ${page}`, alternates: { canonical: `${path}?page=${page}` } };
}

/** Undefined on failure, so the client fetches as before. */
async function fetchUniversities(isNepali: boolean): Promise<University[] | undefined> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/universities?isNepali=${isNepali}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return undefined;
    return (await res.json())?.data?.universities;
  } catch {
    return undefined;
  }
}

export default async function UniversityListingRoute({
  type,
  searchParams,
}: ListingProps & { type: "nepali" | "foreign" }) {
  const [initialPage, initialUniversities] = await Promise.all([
    pageNumber(searchParams),
    fetchUniversities(type === "nepali"),
  ]);
  return (
    <UniversityListing
      type={type}
      initialPage={initialPage}
      initialUniversities={initialUniversities}
    />
  );
}
