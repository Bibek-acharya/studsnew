"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ClipboardList,
  Clock3,
  Loader2,
  LockKeyhole,
  Search,
  SlidersHorizontal,
  Timer,
  Users,
} from "lucide-react";
import { stripHtml } from "@/services/api";
import {
  mockTestsApi,
  type MockTestListPage,
  type MockTestSort,
  type PublicMockTest,
} from "@/services/mockTestsApi";
import CourseCombobox from "@/components/studyResources/CourseCombobox";
import ReviewDialog from "@/components/studyResources/reviews/ReviewDialog";
import { StarRow } from "@/components/studyResources/reviews/Stars";
import { useAuth } from "@/services/AuthContext";
import { useRouter } from "next/navigation";
import FacetGroups from "@/components/studyResources/FacetGroups";
import FilterAccordion from "@/components/studyResources/FilterAccordion";
import { MOCK_TEST_FACET_GROUPS } from "@/components/studyResources/facetConfig";
import type {
  FacetKey,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";
import { hasFacetSelection } from "@/services/catalogFacets";
import { requireStudyResourceCategory } from "../studyResourceCategories";

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: MockTestSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Highest rated" },
  { value: "shortest", label: "Shortest first" },
];
const category = requireStudyResourceCategory("mock-test");

const inputClass =
  "h-11 w-full rounded-lg border border-[#CDD2E4] bg-white px-3 text-sm text-[#0B1035] outline-none transition placeholder:text-[#8A90A8] focus:border-[#2433F5] focus:ring-1 focus:ring-[#2433F5]";

/** The three promises under the header, straight from the prototype. */
const HIGHLIGHTS = [
  {
    icon: Timer,
    title: "Simulate exam conditions",
    text: "Timed tests with a real exam feel",
  },
  {
    icon: ClipboardList,
    title: "Check your score",
    text: "See your result right after you finish",
  },
  {
    icon: BarChart3,
    title: "Know what to improve",
    text: "Find the topics that need more practice",
  },
] as const;

interface MockTestListPageProps {
  /** First page, server-fetched so the collection is indexable. */
  initialPage?: MockTestListPage;
}

function durationLabel(minutes: number | null): string {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "Self-paced";
  return `${value} min`;
}

function TestCard({
  test,
  onOpenReviews,
}: {
  test: PublicMockTest;
  onOpenReviews: () => void;
}) {
  return (
    <article className="flex h-full min-w-0 flex-col gap-3.5 rounded-[14px] border border-[#E4E7F2] bg-white p-[18px] transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#ECEEFF] text-[#2433F5]">
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-xs font-bold uppercase tracking-[0.06em] text-[#2433F5]">
            {test.course || "General"}
          </span>
          <span className="text-xs text-[#5B6178]">Mock test</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F6F7FB] px-2.5 py-1 text-xs font-semibold text-[#2E3450]">
          <Clock3 className="h-3 w-3" aria-hidden="true" />
          {durationLabel(test.duration_minutes)}
        </span>
      </div>

      <h3 className="m-0 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
        {test.title}
      </h3>
      <p className="m-0 line-clamp-2 text-[13px] leading-normal text-[#5B6178]">
        {stripHtml(test.description) || "No description provided."}
      </p>

      <dl className="m-0 grid grid-cols-3 gap-2 rounded-[10px] bg-[#F6F7FB] px-3.5 py-3">
        <div className="flex flex-col items-start">
          <dd className="m-0 order-1 text-xl font-bold leading-tight text-[#0B1035]">
            {test.question_count}
          </dd>
          <dt className="order-2 text-xs text-[#5B6178]">Questions</dt>
        </div>
        <div className="flex flex-col items-start">
          <dd className="m-0 order-1 text-xl font-bold leading-tight text-[#0B1035]">
            {test.duration_minutes && test.duration_minutes > 0
              ? test.duration_minutes
              : "—"}
          </dd>
          <dt className="order-2 text-xs text-[#5B6178]">Minutes</dt>
        </div>
        <div className="flex flex-col items-start">
          <dd className="m-0 order-1 text-xl font-bold leading-tight text-[#0B1035]">
            {test.total_marks}
          </dd>
          <dt className="order-2 text-xs text-[#5B6178]">Marks</dt>
        </div>
      </dl>

      {(test.year || test.course) && (
        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
          {test.course && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Users size={13} aria-hidden="true" />
              <span className="sr-only">Course:</span>
              <span className="truncate">{test.course}</span>
            </span>
          )}
          {test.year && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} aria-hidden="true" />
              <span className="sr-only">Year:</span>
              {test.year}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto h-px bg-[#E4E7F2]" />
      <button
        type="button"
        onClick={onOpenReviews}
        aria-label={
          test.reviews > 0
            ? `Rated ${test.rating.toFixed(1)} out of 5 from ${test.reviews} ratings. Open ratings and reviews`
            : "Rate this test"
        }
        className="inline-flex min-h-8 items-center gap-1 self-start border-0 bg-transparent px-0 text-xs font-semibold text-[#0B1035] hover:text-[#2433F5] focus-visible:outline-2 focus-visible:outline-[#2433F5]"
      >
        {test.reviews > 0 ? (
          <>
            <StarRow value={1} size={13} />
            {test.rating.toFixed(1)}
            <span className="font-normal text-[#5B6178]">({test.reviews})</span>
          </>
        ) : (
          <span className="text-[#2433F5]">Rate this</span>
        )}
      </button>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6178]">
          <LockKeyhole size={12} aria-hidden="true" />
          Sign in to submit
        </span>
        <Link
          href={`/study-resources/mock-test/${test.id}`}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#2433F5] px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
        >
          Open test
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default function MockTestListPage({
  initialPage,
}: MockTestListPageProps) {
  const seeded = useRef(false);
  const [tests, setTests] = useState<PublicMockTest[]>(
    initialPage?.items ?? [],
  );
  const [total, setTotal] = useState(initialPage?.total ?? 0);
  const [loading, setLoading] = useState(!initialPage);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [sort, setSort] = useState<MockTestSort>("newest");
  const [yearOptions, setYearOptions] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [facetSelection, setFacetSelection] = useState<FacetSelection>({});
  const [minRating, setMinRating] = useState(0);
  const [openCourse, setOpenCourse] = useState(true);
  const [openYear, setOpenYear] = useState(true);
  const [reviewTarget, setReviewTarget] = useState<PublicMockTest | null>(null);
  const router = useRouter();
  const { user } = useAuth();
  const [facetOptions, setFacetOptions] = useState<FacetOptions>({});

  useEffect(() => {
    const controller = new AbortController();
    mockTestsApi
      .getFacetOptions({ signal: controller.signal })
      .then(setFacetOptions)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const toggleFacet = (key: FacetKey, value: string) => {
    setFacetSelection((previous) => {
      const current = previous[key] ?? [];
      const has = current.some((v) => v.toLowerCase() === value.toLowerCase());
      return {
        ...previous,
        [key]: has
          ? current.filter((v) => v.toLowerCase() !== value.toLowerCase())
          : [...current, value],
      };
    });
    setPage(1);
  };

  const loadTests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await mockTestsApi.listMockTests({
        q: searchQuery || undefined,
        course: courseFilter || undefined,
        year: yearFilter || undefined,
        facets: hasFacetSelection(facetSelection) ? facetSelection : undefined,
        minRating: minRating || undefined,
        sort,
        page,
        limit: PAGE_SIZE,
      });
      setTests(result.items);
      setTotal(result.total);
      const years = new Set<string>();
      result.items.forEach((item) => {
        if (item.year?.trim()) years.add(item.year.trim());
      });
      setYearOptions(Array.from(years));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load mock tests",
      );
      setTests([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    courseFilter,
    yearFilter,
    facetSelection,
    minRating,
    sort,
    page,
  ]);

  useEffect(() => {
    // The server already delivered page 1; only refetch once filters change.
    if (!seeded.current && initialPage) {
      seeded.current = true;
      return;
    }
    loadTests();
  }, [loadTests, initialPage]);

  const yearsSortedDesc = useMemo(
    () =>
      [...yearOptions].sort((a, b) => {
        const na = Number(a);
        const nb = Number(b);
        if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) {
          return nb - na;
        }
        return b.localeCompare(a);
      }),
    [yearOptions],
  );

  // The banner needs a real signal, so it appears only on the first page of an
  // unfiltered list and only for a test somebody has actually attempted.
  const featured = useMemo(() => {
    if (
      page !== 1 ||
      searchQuery ||
      courseFilter ||
      yearFilter ||
      hasFacetSelection(facetSelection) ||
      minRating > 0
    )
      return null;
    const best = tests.reduce<PublicMockTest | null>(
      (top, test) => (!top || test.attempts > top.attempts ? test : top),
      null,
    );
    return best && best.attempts > 0 ? best : null;
  }, [
    tests,
    page,
    searchQuery,
    courseFilter,
    yearFilter,
    facetSelection,
    minRating,
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const showEmpty = !loading && !error && tests.length === 0;

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setCourseFilter("");
    setYearFilter("");
    setFacetSelection({});
    setMinRating(0);
    setSort("newest");
    setPage(1);
  };
  const submitSearch = () => {
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const filters = (
    <div className="w-full rounded-[14px] border border-[#E4E7F2] bg-white p-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#E4E7F2] pb-4">
        <h2 className="m-0 flex items-center gap-2 text-base font-bold text-[#0B1035]">
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filters
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="min-h-10 border-0 bg-transparent px-1 text-[13px] font-semibold text-[#2433F5] transition-colors hover:text-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
        >
          Reset
        </button>
      </div>
      <FilterAccordion
        title="Course"
        divider={false}
        open={openCourse}
        onToggle={() => setOpenCourse((v) => !v)}
        count={courseFilter ? 1 : 0}
        onClear={() => {
          setCourseFilter("");
          setPage(1);
        }}
      >
        <CourseCombobox
          value={courseFilter}
          onChange={(value) => {
            setCourseFilter(value);
            setPage(1);
          }}
          allowEmpty
          emptyLabel="All courses"
          placeholder="All courses"
          inputClassName={inputClass}
        />
      </FilterAccordion>
      <FilterAccordion
        title="Year"
        open={openYear}
        onToggle={() => setOpenYear((v) => !v)}
        count={yearFilter ? 1 : 0}
        onClear={() => {
          setYearFilter("");
          setPage(1);
        }}
      >
        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter tests by year"
          className={inputClass}
        >
          <option value="">All years</option>
          {yearsSortedDesc.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </FilterAccordion>
      <FacetGroups
        groups={MOCK_TEST_FACET_GROUPS}
        options={facetOptions}
        selection={facetSelection}
        onToggle={toggleFacet}
        minRating={minRating}
        onMinRatingChange={(value) => {
          setMinRating(value);
          setPage(1);
        }}
        onClear={(key) => {
          setFacetSelection((previous) => ({ ...previous, [key]: [] }));
          setPage(1);
        }}
      />
    </div>
  );

  return (
    <div className="min-h-[70vh] bg-[#F6F7FB] text-[#0B1035]">
      <section className="border-b border-[#E4E7F2] bg-white">
        <div className="mx-auto flex w-full max-w-350 flex-col gap-5 px-4 pb-8 pt-7 sm:px-6 min-[1440px]:px-0">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[13px] text-[#5B6178]"
          >
            <Link
              href="/"
              className="text-[#5B6178] no-underline transition-colors hover:text-[#2433F5]"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/study-resources"
              className="text-[#5B6178] no-underline transition-colors hover:text-[#2433F5]"
            >
              All study resources
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#0B1035]">{category.label}</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-1.5">
              <h1 className="m-0 text-3xl font-bold leading-[1.1] tracking-[-0.02em] text-gray-900 sm:text-4xl">
                {category.label}
              </h1>
              <p className="m-0 max-w-2xl text-base leading-normal text-[#5B6178]">
                {category.description} Browse freely — sign in when you are
                ready to submit and get your score with a per-question
                breakdown.
              </p>
            </div>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch();
              }}
              className="flex w-full max-w-140 flex-[1_1_440px] items-center gap-2 rounded-xl border border-[#CDD2E4] bg-white py-1.5 pl-4 pr-1.5 focus-within:border-[#2433F5]"
            >
              <Search
                size={18}
                className="shrink-0 text-[#5B6178]"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Search tests by title or course..."
                aria-label="Search mock tests"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#0B1035] outline-none placeholder:text-[#8A90A8]"
              />
              <button
                type="submit"
                className="h-11 shrink-0 rounded-lg border-0 bg-[#2433F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
              >
                Search
              </button>
            </form>
          </div>

          <ul className="m-0 flex list-none flex-wrap gap-x-8 gap-y-4 border-t border-[#E4E7F2] p-0 pt-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="flex min-w-[220px] flex-1 items-center gap-2.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#ECEEFF] text-[#2433F5]">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-[#0B1035]">
                    {title}
                  </span>
                  <span className="text-[13px] text-[#5B6178]">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-350 flex-col gap-6 px-4 pb-14 pt-7 sm:px-6 min-[1440px]:px-0 lg:flex-row lg:items-start lg:gap-6">
        <aside
          aria-label="Filters"
          className="hidden w-full shrink-0 lg:block lg:w-75"
        >
          {filters}
        </aside>

        {showMobileFilters && (
          <div
            className="fixed inset-0 z-[170] lg:hidden"
            onClick={() => setShowMobileFilters(false)}
          >
            <div className="absolute inset-0 bg-[#0B1035]/45" />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="no-scrollbar absolute bottom-0 left-0 right-0 max-h-[90vh] overflow-y-auto rounded-t-[20px] bg-white shadow-[0_-10px_40px_rgba(11,16,53,0.2)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-2">
                <span className="h-1 w-10 rounded-sm bg-[#CDD2E4]" />
              </div>
              {filters}
              <div className="sticky bottom-0 border-t border-[#E4E7F2] bg-white p-3">
                <button
                  type="button"
                  onClick={() => setShowMobileFilters(false)}
                  className="h-12 w-full rounded-[10px] border-0 bg-[#2433F5] text-[15px] font-semibold text-white transition-colors hover:bg-[#1726C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
                >
                  Show {total} {total === 1 ? "result" : "results"}
                </button>
              </div>
            </div>
          </div>
        )}

        <section aria-label="Mock test list" className="min-w-0 flex-1">
          {!loading && !error && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 w-full text-[15px] text-[#5B6178] lg:w-auto" aria-live="polite">
                <strong className="text-[#0B1035]">
                  {total} {total === 1 ? "mock test" : "mock tests"}
                </strong>{" "}
                match your filters
              </p>
              <button
                type="button"
                onClick={() => setShowMobileFilters(true)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#CDD2E4] bg-white px-4 text-sm font-semibold text-[#0B1035] transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5] lg:hidden"
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                Filters
              </button>
              <label className="flex flex-1 items-center gap-2 text-sm text-[#5B6178] lg:flex-none">
                Sort by
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as MockTestSort);
                    setPage(1);
                  }}
                  className="h-10 rounded-lg border border-[#CDD2E4] bg-white px-2.5 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {featured && !loading && !error && (
            <section
              aria-label="Featured test"
              className="mb-5 flex flex-wrap items-center gap-x-8 gap-y-5 rounded-2xl bg-[#2433F5] px-7 py-6 text-white"
            >
              <div className="flex min-w-[260px] flex-[1_1_360px] flex-col gap-2">
                <span className="self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">
                  MOST ATTEMPTED
                </span>
                <h2 className="m-0 text-2xl font-bold leading-[1.2]">
                  {featured.title}
                </h2>
                <p className="m-0 line-clamp-2 text-sm leading-normal text-[#E3E6FF]">
                  {stripHtml(featured.description) ||
                    "Take it under real exam timing and see your score right away."}
                </p>
              </div>
              <dl className="m-0 flex gap-7">
                {[
                  { label: "Questions", value: featured.question_count },
                  {
                    label: "Minutes",
                    value:
                      featured.duration_minutes && featured.duration_minutes > 0
                        ? featured.duration_minutes
                        : "—",
                  },
                  { label: "Marks", value: featured.total_marks },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col">
                    <dd className="m-0 order-1 text-2xl font-bold">
                      {stat.value}
                    </dd>
                    <dt className="order-2 text-xs text-[#D5D9FF]">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
              <Link
                href={`/study-resources/mock-test/${featured.id}`}
                className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-white px-5 text-[15px] font-bold text-[#2433F5] no-underline transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Start test
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-24 text-[#5B6178]">
              <Loader2 size={28} className="animate-spin text-[#2433F5]" />
              <span className="sr-only">Loading mock tests</span>
            </div>
          ) : error ? (
            <div className="rounded-[14px] border border-dashed border-rose-200 bg-rose-50/50 p-10 text-center text-sm text-rose-700">
              {error}
            </div>
          ) : showEmpty ? (
            <div className="rounded-[14px] border border-dashed border-[#CDD2E4] bg-white p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECEEFF] text-[#2433F5]">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0B1035]">
                No mock tests available yet
              </p>
              <p className="mt-1 text-sm text-[#5B6178]">
                New practice sets are added regularly. Check back soon or try
                another filter.
              </p>
            </div>
          ) : (
            <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
              {tests.map((test) => (
                <li key={test.id} className="min-w-0">
                  <TestCard
                    test={test}
                    onOpenReviews={() => setReviewTarget(test)}
                  />
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && !loading && !error && (
            <nav
              className="mt-6 flex items-center justify-center gap-3"
              aria-label="Mock test pages"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="min-h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-4 text-sm font-semibold text-[#0B1035] transition-colors hover:bg-[#EEF0F8] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-[#5B6178]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="min-h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-4 text-sm font-semibold text-[#0B1035] transition-colors hover:bg-[#EEF0F8] disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </div>
      {reviewTarget && (
        <ReviewDialog
          open
          onClose={() => setReviewTarget(null)}
          target="mock-tests"
          id={reviewTarget.id}
          title={reviewTarget.title}
          noun="mock test"
          signedIn={Boolean(user)}
          onSignIn={() => {
            setReviewTarget(null);
            router.push("/login");
          }}
          onChanged={(summary) =>
            setTests((prev) =>
              prev.map((t) =>
                t.id === reviewTarget.id
                  ? { ...t, rating: summary.average, reviews: summary.count }
                  : t,
              ),
            )
          }
        />
      )}
    </div>
  );
}
