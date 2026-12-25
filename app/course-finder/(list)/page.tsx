import type { Metadata } from "next";
import type { GlobalCourse } from "@/types/course";
import CourseFinderView from "../CourseFinderView";
import {
  fetchGlobalCourses,
  fetchCourseFilterCounts,
} from "@/services/course-api";

export const revalidate = 300;

// The full records are several MB; the list reads only these fields.
const slim = (c: GlobalCourse) =>
  ({
    id: c.id,
    title: c.title,
    level: c.level,
    duration: c.duration,
    affiliationName: c.affiliationName,
    nonUniversityAffiliation: c.nonUniversityAffiliation,
    field: c.field,
    fieldOfStudy: c.fieldOfStudy,
    estFee: c.estFee,
    bannerUrl: c.bannerUrl,
  }) as GlobalCourse;

type Props = { searchParams: Promise<{ page?: string }> };

const pageNumber = async (searchParams: Props["searchParams"]) =>
  Math.max(1, Math.floor(Number((await searchParams).page)) || 1);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = await pageNumber(searchParams);
  if (page === 1) return {};
  return {
    title: `Courses in Nepal - Page ${page}`,
    alternates: { canonical: `/course-finder?page=${page}` },
  };
}

export default async function CourseFinderHomePage({ searchParams }: Props) {
  const initialPage = await pageNumber(searchParams);
  const [coursesResponse, filterCounts] = await Promise.all([
    fetchGlobalCourses(1, 100).catch(() => undefined as undefined),
    fetchCourseFilterCounts().catch(() => undefined as undefined),
  ]);

  return (
    <CourseFinderView
      initialPage={initialPage}
      initialCourses={coursesResponse?.courses.map(slim)}
      initialFilterCounts={filterCounts}
    />
  );
}
