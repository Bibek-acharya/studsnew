import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  CircleHelp,
  Clock3,
  FileText,
  GraduationCap,
  Play,
  PlaySquare,
  Timer,
  Upload,
  type LucideIcon,
} from "lucide-react";
import type { StudyResource } from "@/services/studyResourcesApi";
import {
  STUDY_RESOURCE_CATEGORIES,
  type StudyResourceCategoryIcon,
} from "./studyResourceCategories";
import {
  formatResourceDate,
  pickPopularNotes,
  resourceFileType,
} from "./studyResourcesLandingFormat";
import { formatCount, formatDuration, formatFileSize } from "./videoFormat";
import ResourcePreviewButton from "./ResourcePreviewButton";
import StudyResourcesHeroSearch from "./StudyResourcesHeroSearch";
import UploadNotesButton from "./upload/UploadNotesButton";

interface StudyResourcesLandingProps {
  /** Published notes, already fetched by the route. Empty hides the section. */
  notes: StudyResource[];
  /** Published video lectures. Empty hides the section. */
  videos: StudyResource[];
}

/**
 * Icons for the six collections, matching the prototype's own set: a file for
 * notes, a clock for past papers, a question mark, bars for the syllabus, a
 * play frame and a timer.
 */
const CATEGORY_ICONS: Record<StudyResourceCategoryIcon, LucideIcon> = {
  notes: FileText,
  "past-questions": Clock3,
  "model-questions": CircleHelp,
  syllabus: BarChart3,
  video: PlaySquare,
  "mock-test": Timer,
};

/** The prototype's action copy per collection. */
const CATEGORY_ACTIONS: Record<string, string> = {
  "study-notes": "Read notes",
  "past-questions": "View papers",
  "model-questions": "Practice now",
  syllabus: "View syllabus",
  "video-lectures": "Watch now",
  "mock-test": "Try now",
};

/** The prototype's shared card shell, in the site's own utility classes. */
const CARD_SHELL =
  "rounded-2xl border border-[#E4E7F2] bg-white transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]";

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]";

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[22px] font-bold leading-[1.25] md:text-[26px] text-[#0B1035]">
          {title}
        </h2>
        <p className="m-0 text-[15px] text-[#5B6178]">{description}</p>
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#2433F5] no-underline hover:text-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
        >
          {action.label}
          <ArrowRight width={16} height={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function StudyResourcesLanding({
  notes,
  videos,
}: StudyResourcesLandingProps) {
  const popularNotes = pickPopularNotes(notes);

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-[#0B1035]">
      {/* Hero */}
      <section className="border-b border-[#E4E7F2] bg-[#EEF0FF]">
        <div className="mx-auto flex w-full max-w-350 flex-wrap items-center gap-7 px-4 pb-10 pt-7 sm:px-6 md:gap-12 md:pb-16 md:pt-14 xl:px-0">
          <div className="flex min-w-0 flex-[1_1_300px] md:flex-[1_1_460px] flex-col items-start gap-[22px]">
            <span className="self-start rounded-full border border-[#C9CEFF] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#2433F5]">
              Your all-in-one study hub
            </span>
            <h1 className="m-0 text-[38px] font-bold leading-[1.08] tracking-[-0.025em] text-[#0B1035] sm:text-[56px]">
              Study Smarter,
              <br />
              <span className="text-[#2433F5]">Score Higher</span>
            </h1>
            <p className="m-0 text-base leading-normal text-[#5B6178] md:text-lg">
              Notes. Past papers. Study guides. Quizzes.
            </p>

            <StudyResourcesHeroSearch />

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[13px] text-[#5B6178]">Popular:</span>
              {[
                { label: "Study Notes", href: "/study-resources/study-notes" },
                {
                  label: "Past Questions",
                  href: "/study-resources/past-questions",
                },
                { label: "Mock Tests", href: "/study-resources/mock-test" },
              ].map((chip) => (
                <Link
                  key={chip.href}
                  href={chip.href}
                  className="inline-flex min-h-9 items-center rounded-full border border-[#E4E7F2] bg-white px-3.5 text-[13px] font-medium text-[#0B1035] no-underline transition-colors hover:border-[#C9CEFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-[1_1_300px] justify-center md:flex-[1_1_400px]">
            <div className="relative flex h-[400px] w-full max-w-[358px] md:h-[540px] md:max-w-[480px] items-end justify-center">
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-14 -ml-40 h-80 w-80 md:top-[70px] md:-ml-[210px] md:h-[420px] md:w-[420px] max-w-full rounded-full bg-[#D5DAFF]"
              />
              <Image
                src="/study-resources/hero-student.png"
                alt="Smiling student holding notebooks and giving a thumbs up"
                width={322}
                height={686}
                priority
                className="relative block h-[400px] w-auto md:h-[540px] max-w-full object-contain"
              />
              <div className="absolute left-0 top-[34%] z-[2] flex items-center gap-2.5 rounded-[14px] bg-white px-4 py-3 shadow-[0_12px_30px_rgba(11,16,53,0.12)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#ECEEFF] text-[#2433F5]">
                  <Bell width={18} height={18} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-[#0B1035]">
                  New resource alerts
                </span>
              </div>
              <div className="absolute bottom-14 right-0 z-[2] flex items-center gap-2.5 rounded-[14px] bg-white px-4 py-3 shadow-[0_12px_30px_rgba(11,16,53,0.12)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#E7F6EC] text-[#15803D]">
                  <Check width={18} height={18} aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-[#0B1035]">
                    Free study resources
                  </span>
                  <span className="text-xs text-[#5B6178]">
                    Notes · Papers · Guides
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-350 flex-col gap-12 px-4 pb-[72px] pt-7 sm:px-6 md:gap-16 md:pt-10 xl:px-0">
        {/* Student / teacher calls to action */}
        <div className="flex flex-wrap gap-5">
          <div className="flex flex-[1_1_300px] items-center gap-5 rounded-[18px] border border-[#2433F5] bg-[#2433F5] p-[22px] md:flex-[1_1_360px] md:p-7">
            <div className="flex flex-1 flex-col items-start gap-2">
              <h2 className="m-0 text-[22px] font-bold text-white">
                For Students
              </h2>
              <p className="m-0 mb-2 text-[15px] leading-normal text-[#E3E6FF]">
                Browse notes, guides and practice papers for every subject.
              </p>
              <Link
                href="/study-resources/study-notes"
                className="inline-flex h-[46px] items-center gap-2 rounded-[10px] bg-white px-5 text-sm font-semibold text-[#2433F5] no-underline transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Browse resources
                <ArrowRight width={16} height={16} aria-hidden="true" />
              </Link>
            </div>
            <span className="flex h-14 w-14 md:h-[72px] md:w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-white/15 text-white">
              <GraduationCap width={34} height={34} aria-hidden="true" />
            </span>
          </div>

          <div className="flex flex-[1_1_300px] items-center gap-5 rounded-[18px] border border-[#E4E7F2] bg-white p-[22px] md:flex-[1_1_360px] md:p-7">
            <div className="flex flex-1 flex-col items-start gap-2">
              <h2 className="m-0 text-[22px] font-bold text-[#0B1035]">
                For Teachers
              </h2>
              <p className="m-0 mb-2 text-[15px] leading-normal text-[#5B6178]">
                Share your notes and guides with learners everywhere.
              </p>
              <UploadNotesButton
                className={`${PRIMARY_BUTTON} h-[46px] px-5 text-sm`}
              >
                Upload notes
                <ArrowRight width={16} height={16} aria-hidden="true" />
              </UploadNotesButton>
            </div>
            <span className="flex h-14 w-14 md:h-[72px] md:w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-[#ECEEFF] text-[#2433F5]">
              <Upload width={34} height={34} aria-hidden="true" />
            </span>
          </div>
        </div>

        {/* The six collections */}
        <section className="flex flex-col gap-6">
          <SectionHeader
            title="Study Resources"
            description="Fresh study material added regularly."
          />
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
            {STUDY_RESOURCE_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.icon];
              const action = CATEGORY_ACTIONS[category.slug] ?? "Explore";
              return (
                <Link
                  key={category.slug}
                  href={category.href}
                  className={`flex flex-col gap-2.5 p-[22px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5] ${CARD_SHELL}`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECEEFF] text-[#2433F5]">
                    <Icon width={20} height={20} aria-hidden="true" />
                  </span>
                  <h3 className="mb-0 mt-1.5 text-lg font-semibold text-[#0B1035]">
                    {category.label}
                  </h3>
                  <p className="m-0 flex-1 text-sm leading-[1.55] text-[#5B6178]">
                    {category.description}
                  </p>
                  <span className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-[#2433F5]">
                    {action}
                    <ArrowRight width={16} height={16} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Popular notes, from the real catalogue */}
        {popularNotes.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader
              title="Popular Subject Notes"
              description="Most downloaded notes across subjects."
              action={{
                label: "View all notes",
                href: "/study-resources/study-notes",
              }}
            />
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
              {popularNotes.map((note) => (
                <article
                  key={note.id}
                  className={`flex flex-col gap-3.5 p-[18px] ${CARD_SHELL}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#ECEEFF] text-[#2433F5]">
                      <FileText width={20} height={20} aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#2433F5]">
                        {note.course || "General"}
                      </span>
                      <span className="text-xs text-[#5B6178]">Notes</span>
                    </div>
                  </div>
                  <h3 className="m-0 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
                    {note.title}
                  </h3>
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
                    <span>{formatResourceDate(note.created_at)}</span>
                    <span>
                      {resourceFileType(note)} ·{" "}
                      {formatFileSize(note.file_size)}
                    </span>
                  </div>
                  <div className="h-px bg-[#E4E7F2]" />
                  <div className="flex items-center gap-2.5 text-[13px] text-[#5B6178]">
                    {formatCount(note.downloads)} downloads
                  </div>
                  <div className="flex gap-2">
                    <ResourcePreviewButton
                      resource={note}
                      className={`${PRIMARY_BUTTON} h-11 flex-1 text-sm`}
                    />
                    <Link
                      href="/study-resources/study-notes"
                      aria-label="Browse all study notes"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[#CDD2E4] text-[#0B1035] transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
                    >
                      <ArrowRight width={18} height={18} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Mock tests and teachers */}
        <div className="flex flex-wrap gap-5">
          <div className="flex flex-[1_1_300px] flex-col items-start gap-3 rounded-[20px] bg-[#0B1035] p-6 md:flex-[1_1_400px] md:p-9">
            <span className="text-xs font-semibold tracking-[0.08em] text-[#AEB4FF]">
              MOCK TESTS
            </span>
            <h2 className="m-0 text-[24px] font-bold leading-[1.25] md:text-[28px] text-white">
              Prepare smarter with full-length mock tests
            </h2>
            <p className="m-0 mb-2 text-[15px] leading-[1.55] text-[#C9CCE6]">
              Simulate real exam conditions, check your score and know what to
              improve next.
            </p>
            <Link
              href="/study-resources/mock-test"
              className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-white px-5 text-[15px] font-semibold text-[#0B1035] no-underline transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Start free test
              <ArrowRight width={16} height={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-[1_1_300px] flex-col items-start gap-3 rounded-[20px] bg-[#E3E6FF] p-6 md:flex-[1_1_400px] md:p-9">
            <span className="text-xs font-semibold tracking-[0.08em] text-[#2433F5]">
              FOR TEACHERS
            </span>
            <h2 className="m-0 text-[24px] font-bold leading-[1.25] md:text-[28px] text-[#0B1035]">
              Share your notes with learners everywhere
            </h2>
            <p className="m-0 mb-2 text-[15px] leading-[1.55] text-[#3A4170]">
              Upload your study notes and help students revise faster for every
              exam.
            </p>
            <UploadNotesButton
              className={`${PRIMARY_BUTTON} h-12 px-5 text-[15px]`}
            >
              Upload notes
              <ArrowRight width={16} height={16} aria-hidden="true" />
            </UploadNotesButton>
          </div>
        </div>

        {/* Video lectures, from the real catalogue */}
        {videos.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeader
              title="Video Lectures"
              description="Focused lessons you can revisit at your own pace."
              action={{
                label: "View all lectures",
                href: "/study-resources/video-lectures",
              }}
            />
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))]">
              {videos.map((video) => (
                <article
                  key={video.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border border-[#E4E7F2] bg-white transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]`}
                >
                  <Link
                    href="/study-resources/video-lectures"
                    aria-label={`Browse video lectures: ${video.title}`}
                    className="relative flex aspect-video items-center justify-center bg-[#ECEEFF] text-[#2433F5]"
                  >
                    {video.course && (
                      <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-[3px] text-xs font-semibold text-[#2433F5]">
                        {video.course}
                      </span>
                    )}
                    <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#2433F5] text-white">
                      <Play
                        width={20}
                        height={20}
                        fill="currentColor"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 rounded-md bg-[#0B1035]/85 px-2 py-0.5 text-xs font-semibold text-white">
                      {formatDuration(video.duration_seconds)}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <h3 className="m-0 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
                      {video.title}
                    </h3>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6E8F5] text-xs font-bold text-[#0B1035]">
                        {(video.course || "SR").slice(0, 2).toUpperCase()}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[11px] text-[#5B6178]">
                          {video.course || "Study resources"} ·{" "}
                          {formatResourceDate(video.created_at)}
                        </span>
                        <span className="text-[13px] font-semibold text-[#0B1035]">
                          {formatCount(video.views)} views
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
