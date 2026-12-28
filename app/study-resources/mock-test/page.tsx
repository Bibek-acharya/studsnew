import { createStudyResourceCategoryMetadata } from "@/components/studyResources/StudyResourceCategoryPage";
import MockTestListPage from "@/components/studyResources/mockTests/MockTestListPage";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/components/studyResources/resourceJsonLd";
import { mockTestsApi } from "@/services/mockTestsApi";

const FIRST_PAGE_SIZE = 12;

export const metadata = createStudyResourceCategoryMetadata("mock-test");

// Segment configs must stay literal values for the compiler to read them.
export const revalidate = 300;

async function getFirstPageOfTests() {
  try {
    return await mockTestsApi.listMockTests(
      // The same order the page opens with, so the first refetch does not reshuffle.
      { page: 1, limit: FIRST_PAGE_SIZE, sort: "popular" },
      { revalidate: 300 },
    );
  } catch {
    // A cold API must not take the page down; the client retries on mount.
    return undefined;
  }
}

export default async function MockTestRoutePage() {
  const initialPage = await getFirstPageOfTests();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Mock Tests", path: "/study-resources/mock-test" },
        ])}
      />
      <MockTestListPage initialPage={initialPage} />
    </>
  );
}
