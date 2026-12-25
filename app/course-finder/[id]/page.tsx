import { entityId, entityPath, queryString } from "@/lib/seo/entityPath";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { fetchCourseDetailsById } from "@/services/course-api";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbList } from "@/components/seo/helpers";
import { metaDescription } from "@/lib/seo/text";
import RelatedColleges, { fetchColleges } from "@/components/seo/RelatedColleges";
import CourseDetailView from "./CourseDetailView";

export const revalidate = 300;

function stripHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadCourseDetails(id: string) {
  try {
    return await fetchCourseDetailsById(id);
  } catch (error) {
    if ((error as { status?: number })?.status === 404) {
      return null;
    }
    // Non-404 failures render the existing empty-state UI (same as client behavior).
    return undefined;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = entityId((await params).id);
  const details = await loadCourseDetails(id);
  const course = details?.course;

  const name = stripHtml(course?.title || "");
  const title = `${name ? `${name} in Nepal: Colleges, Fees and Syllabus` : "Course Details"} | Studsphere`;
  const description = metaDescription(
    course?.description || "",
    `${name || "Course"} in Nepal: colleges offering it, fees, eligibility and syllabus on Studsphere.`,
  );

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: course ? entityPath("/course-finder", id, stripHtml(course.title || "")) : "./" },
    openGraph: {
      title,
      description,
      type: "website",
      ...(course?.bannerUrl ? { images: [course.bannerUrl] } : {}),
    },
  };
}

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const segment = (await params).id;
  const id = entityId(segment);
  const details = await loadCourseDetails(id);

  if (details === null) {
    notFound();
  }

  const course = details?.course;
  const name = stripHtml(course?.title || "");
  const path = entityPath("/course-finder", id, name);
  // Only once the course has loaded: without its name there is nothing to redirect to.
  if (name && path !== `/course-finder/${segment}`) permanentRedirect(path + queryString(await searchParams));
  const url = absoluteUrl(path) ?? "";
  const offering = /^\d+$/.test(id) ? await fetchColleges(`limit=18&course=${id}`) : [];

  return (
    <div className="min-h-screen font-sans">
      {name && (
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Course",
              name,
              url,
              description: metaDescription(course?.description || "", `${name} course in Nepal.`),
              ...(course?.affiliationName
                ? { provider: { "@type": "CollegeOrUniversity", name: course.affiliationName } }
                : {}),
            },
            breadcrumbList([
              { name: "Home", url: absoluteUrl("/") },
              { name: "Courses", url: absoluteUrl("/course-finder") },
              { name, url },
            ]),
          ]}
        />
      )}
      <CourseDetailView details={details ?? undefined} />
      <RelatedColleges title={`Colleges offering ${name}`} colleges={offering} />
    </div>
  );
}
