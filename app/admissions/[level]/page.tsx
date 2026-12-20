import { notFound, permanentRedirect } from "next/navigation";
import { admissionService } from "@/services/admission.api";
import AdmissionLevelClient, {
  type AdmissionInitialData,
} from "./AdmissionLevelClient";
import { DEFAULT_ADMISSION_FILTERS } from "./types";

export const revalidate = 300;

// Real admission levels exposed publicly (mirrors the sitemap's admission level routes).
const ADMISSION_LEVELS = ["high-school", "diploma", "bachelor", "master", "a-level"];
// Old aliases redirect to the canonical level so each level has one URL.
const LEVEL_ALIASES: Record<string, string> = { "+2": "high-school", ctevt: "diploma" };

export default async function AdmissionsLevelPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: rawLevel } = await params;
  const level = decodeURIComponent(rawLevel);
  if (LEVEL_ALIASES[level]) permanentRedirect(`/admissions/${LEVEL_ALIASES[level]}`);
  if (!ADMISSION_LEVELS.includes(level)) {
    notFound();
  }

  let initialData: AdmissionInitialData | undefined;
  try {
    const response = await admissionService.getPublishedAdmissionColleges(
      level,
      1,
      18,
      { sortBy: DEFAULT_ADMISSION_FILTERS.sortBy },
    );
    initialData = {
      colleges: response?.data?.colleges || [],
      pagination:
        response?.data?.pagination || {
          page: 1,
          pageSize: 18,
          total: 0,
          totalPages: 1,
        },
    };
  } catch {
    // Let the client fetch handle loading/error states when the initial fetch fails.
  }

  return <AdmissionLevelClient level={level} initialData={initialData} />;
}
