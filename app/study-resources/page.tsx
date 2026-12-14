import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { collectionJsonLd } from "@/components/studyResources/resourceJsonLd";
import StudyResourcesLanding from "@/components/studyResources/StudyResourcesLanding";
import {
  normalizeStudyResourceList,
  studyResourcesApi,
  type StudyResource,
} from "@/services/studyResourcesApi";

export const metadata: Metadata = {
  title: {
    absolute: "Study Notes, Past Questions & Revision Resources | Studsphere",
  },
  description:
    "Browse study notes, past and model questions, syllabi, video lectures, and mock-test resources for focused exam preparation.",
  alternates: { canonical: "/study-resources" },
  openGraph: {
    title: "Study Resources for Better Exam Preparation",
    description:
      "Find practical study notes, previous-year questions, model questions, syllabi, video lectures and mock tests in one place.",
    url: "/study-resources",
    type: "website",
  },
};

export const revalidate = 300;

const NOTES_SHOWCASE_SIZE = 20;
const VIDEO_SHOWCASE_SIZE = 4;

/**
 * The two live showcases on the landing.
 *
 * Both are optional decoration rather than the catalogue itself, so a failed
 * collection hides its section instead of taking the page down: the landing
 * still renders the hero, the six collection links and the banners from a cold
 * or unreachable API. `allSettled` is what keeps one failure from cancelling
 * the other.
 *
 * Notes are fetched wider than the five cards shown because the section picks
 * the best rated ones; a single page of five would be "latest", not
 * "top rated".
 */
async function getLandingCollections(): Promise<{
  notes: StudyResource[];
  videos: StudyResource[];
}> {
  const [notes, videos] = await Promise.allSettled([
    studyResourcesApi.listStudyResources(
      // Server-side rating order, so the section ranks the whole collection
      // rather than only its twenty newest rows.
      { type: "study-notes", sort: "rating", limit: NOTES_SHOWCASE_SIZE },
      { revalidate: 300 },
    ),
    studyResourcesApi.listVideoLectures(
      { limit: VIDEO_SHOWCASE_SIZE },
      { revalidate: 300 },
    ),
  ]);

  // A failed fetch hides its section, but never silently: without a log a dead
  // API looks exactly like an empty catalogue.
  for (const [name, result] of [["notes", notes], ["videos", videos]] as const) {
    if (result.status === "rejected") {
      console.error(`Study resources landing: could not load ${name}`, result.reason);
    }
  }

  return {
    notes:
      notes.status === "fulfilled"
        ? normalizeStudyResourceList(notes.value).items
        : [],
    videos: videos.status === "fulfilled" ? videos.value.items : [],
  };
}

export default async function StudyResourcesRoutePage() {
  const { notes, videos } = await getLandingCollections();

  return (
    <>
      <JsonLd
        data={collectionJsonLd(
          {
            label: "Study Resources",
            href: "/study-resources",
            description:
              "Study notes, past and model questions, syllabi, video lectures and mock tests.",
          },
          notes,
        )}
      />
      <StudyResourcesLanding notes={notes} videos={videos} />
    </>
  );
}
