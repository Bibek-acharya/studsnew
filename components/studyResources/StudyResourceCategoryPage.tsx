import StudyResourcesLoading from "@/app/study-resources/loading";
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import JsonLd from "@/components/seo/JsonLd";
import {
  normalizeStudyResourceList,
  studyResourcesApi,
  type StudyResource,
} from "@/services/studyResourcesApi";
import { breadcrumbJsonLd, collectionJsonLd } from "./resourceJsonLd";
import StudyResourcesPage from "./StudyResourcesPage";
import MockTestListPage from "./mockTests/MockTestListPage";
import {
  getStudyResourceCategory,
  pageSizeFor,
  resolveLockedApiType,
  type ApiStudyResourceType,
  type StudyResourceCategory,
  type StudyResourceCategoryRender,
  type StudyResourceCategorySlug,
} from "./studyResourceCategories";

const THIN_PLACEHOLDER_STATUSES = new Set<StudyResourceCategory["status"]>([
  "coming-soon",
  "planned",
]);

export function createStudyResourceCategoryMetadata(
  slug: StudyResourceCategorySlug,
): Metadata {
  const category = getStudyResourceCategory(slug);
  if (!category) return {};

  const isPlaceholder = THIN_PLACEHOLDER_STATUSES.has(category.status);

  return {
    title: {
      absolute:
        category.status === "available"
          ? `${category.label} — Free Study Materials | Studsphere`
          : `${category.label} | Studsphere`,
    },
    description: category.description,
    alternates: { canonical: category.href },
    openGraph: {
      title: `${category.label} | Studsphere`,
      description: category.description,
      url: category.href,
      type: "website",
    },
    robots: isPlaceholder
      ? { index: false, follow: true }
      : { index: true, follow: true },
  };
}

/** The first page of a document collection, or undefined if the API is down. */
async function getFirstPage(apiType: ApiStudyResourceType) {
  try {
    const response = await studyResourcesApi.listStudyResources(
      { type: apiType, page: 1, limit: pageSizeFor(apiType) },
      { revalidate: 300 },
    );
    return normalizeStudyResourceList(response);
  } catch {
    // A cold API must not take the page down; the client loads on mount.
    return undefined;
  }
}

/** Picks the surface for a category. Each `render` kind has one owner. */
export async function renderCategorySurface(
  render: StudyResourceCategoryRender,
  category: StudyResourceCategory,
) {
  switch (render) {
    case "mock-tests":
      return <MockTestListPage />;
    case "resources":
    default: {
      const lockedType = resolveLockedApiType(category);
      if (!lockedType) notFound();
      // The list reads useSearchParams; a static render would send none of it.
      await connection();
      const first = await getFirstPage(lockedType);
      const items: StudyResource[] = first?.items ?? [];
      return (
        <>
          <JsonLd
            data={[
              breadcrumbJsonLd([{ name: category.label, path: category.href }]),
              collectionJsonLd(category, items),
            ]}
          />
          {/* useSearchParams reads the URL on the client; without a boundary
              the whole route bails out of static rendering. */}
          <Suspense fallback={<StudyResourcesLoading />}>
            <StudyResourcesPage
              lockedType={lockedType}
              initialPage={first ? { items, total: first.total } : undefined}
            />
          </Suspense>
        </>
      );
    }
  }
}

export default async function StudyResourceCategoryPage({
  slug,
}: {
  slug: StudyResourceCategorySlug;
}) {
  const category = getStudyResourceCategory(slug);
  if (!category) notFound();

  return renderCategorySurface(category.render, category);
}
