import StudyResourceCategoryPage, {
  createStudyResourceCategoryMetadata,
} from "@/components/studyResources/StudyResourceCategoryPage";

const SLUG = "video-lectures" as const;

export const metadata = createStudyResourceCategoryMetadata(SLUG);

export default function VideoLecturesRoutePage() {
  return <StudyResourceCategoryPage slug={SLUG} />;
}
