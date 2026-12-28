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
  Award,
  Clock3,
  FileText,
  Loader2,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  Target,
  Timer,
} from "lucide-react";
import { stripHtml } from "@/services/api";
import {
  mockTestsApi,
  type MockTestListPage,
  type MockTestSort,
  type PublicMockTest,
} from "@/services/mockTestsApi";
import EmptyState from "@/components/studyResources/EmptyState";
import ReviewDialog from "@/components/studyResources/reviews/ReviewDialog";
import NotesPager from "@/components/studyResources/notes/NotesPager";
import RatingPill from "@/components/studyResources/reviews/RatingPill";
import {
  DIFFICULTY_COLOURS,
  facultyVisual,
} from "@/components/studyResources/cardVisuals";
import { useAuth } from "@/services/AuthContext";
import StudyResourceFilterPanel from "@/components/studyResources/StudyResourceFilterPanel";
import { MOCK_TEST_FACET_GROUPS } from "@/components/studyResources/facetConfig";
import type {
  FacetKey,
  FacetOptions,
  FacetSelection,
} from "@/services/catalogFacets";
import { countFacetSelection, hasFacetSelection } from "@/services/catalogFacets";

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: MockTestSort; label: string }[] = [
  { value: "popular", label: "Most popular" },
  { value: "newest", label: "Newest" },
  { value: "shortest", label: "Shortest first" },
];

/** The three promises under the header, straight from the prototype. */
const HIGHLIGHTS = [
  {
    icon: Timer,
    title: "Simulate exam conditions",
    text: "Timed tests with a real exam feel",
  },
  {
    icon: Award,
    title: "Check your score",
    text: "See your result right after you finish",
  },
  {
    icon: Target,
    title: "Know what to improve",
    text: "Find the topics that need more practice",
  },
] as const;

interface MockTestListPageProps {
  /** First page, server-fetched so the collection is indexable. */
  initialPage?: MockTestListPage;
}

function TestCard({
  test,
  onOpenReviews,
}: {
  test: PublicMockTest;
  onOpenReviews: () => void;
}) {
  const href = `/study-resources/mock-test/${test.id}`;
  const difficulty = test.difficulty ? DIFFICULTY_COLOURS[test.difficulty] : undefined;
  return (
    <article className="flex h-full min-w-0 flex-col gap-3.5 rounded-[14px] border border-[#E4E7F2] bg-white p-[18px] transition-[box-shadow,border-color] duration-150 hover:border-[#C9CEFF] hover:shadow-[0_6px_20px_rgba(11,16,53,0.07)]">
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[10px] bg-[linear-gradient(135deg,rgba(255,255,255,.16)_0%,rgba(255,255,255,0)_55%)] bg-[#0000FF] text-white">
        <Timer size={46} className="opacity-[.92]" aria-hidden="true" />
        {/* The title below is the same link, so this one stays out of the tab order. */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />
        <RatingPill rating={test.rating} reviews={test.reviews} onClick={onOpenReviews} />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-xs font-bold uppercase tracking-[0.06em]"
            style={{ color: facultyVisual(test.faculty).fg }}
          >
            {test.level || test.course || "General"}
          </span>
          <span className="truncate text-xs text-[#5B6178]">
            {test.faculty || "Mock test"}
          </span>
        </div>
        {test.difficulty && (
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F6F7FB] px-2.5 py-1 text-xs font-semibold text-[#2E3450]"
            style={difficulty && { background: difficulty.bg, color: difficulty.fg }}
          >
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {test.difficulty}
          </span>
        )}
      </div>

      <h3 className="m-0 line-clamp-2 min-h-[43px] text-base font-semibold leading-[1.35] text-[#0B1035]">
        <Link href={href} className="text-inherit no-underline hover:text-[#2433F5]">
          {test.title}
        </Link>
      </h3>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13px] text-[#5B6178]">
        <span className="inline-flex items-center gap-1.5">
          <FileText size={14} aria-hidden="true" />
          {test.question_count} questions
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3 size={14} aria-hidden="true" />
          {test.duration_minutes && test.duration_minutes > 0
            ? `${test.duration_minutes} min`
            : "Untimed"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Star size={14} aria-hidden="true" />
          {test.total_marks} marks
        </span>
      </div>

      <Link
        href={href}
        aria-label={`Start test: ${test.title}`}
        className="mt-auto inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] px-4 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-[#1726C4] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5]"
      >
        <Play size={16} aria-hidden="true" />
        Start test
      </Link>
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
  const [sort, setSort] = useState<MockTestSort>("popular");
  const [page, setPage] = useState(1);
  const [facetSelection, setFacetSelection] = useState<FacetSelection>({});
  const [reviewTarget, setReviewTarget] = useState<PublicMockTest | null>(null);
  const { user } = useAuth();
  const [facetOptions, setFacetOptions] = useState<FacetOptions>({});

  useEffect(() => {
    const controller = new AbortController();
    mockTestsApi
      .getFacetOptions({
        signal: controller.signal,
        levels: facetSelection.level,
        faculties: facetSelection.faculty,
      })
      .then(setFacetOptions)
      .catch(() => {});
    return () => controller.abort();
  }, [facetSelection.level, facetSelection.faculty]);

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
        facets: hasFacetSelection(facetSelection) ? facetSelection : undefined,
        sort,
        page,
        limit: PAGE_SIZE,
      });
      setTests(result.items);
      setTotal(result.total);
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
    facetSelection,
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

  // The banner needs a real signal, so it appears only on the first page of an
  // unfiltered list and only for a test somebody has actually attempted.
  const featured = useMemo(() => {
    if (
      page !== 1 ||
      searchQuery ||
      courseFilter ||
      hasFacetSelection(facetSelection)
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
    facetSelection,
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const showEmpty = !loading && !error && tests.length === 0;

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setCourseFilter("");
    setFacetSelection({});
    setSort("popular");
    setPage(1);
  };
  const submitSearch = () => {
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const chips = [
    ...(searchQuery
      ? [
          {
            id: "q",
            label: `“${searchQuery}”`,
            remove: () => {
              setSearchInput("");
              setSearchQuery("");
              setPage(1);
            },
          },
        ]
      : []),
    ...(Object.keys(facetSelection) as FacetKey[]).flatMap((key) =>
      (facetSelection[key] ?? []).map((value) => ({
        id: `${key}:${value}`,
        label: value,
        remove: () => toggleFacet(key, value),
      })),
    ),
  ];

  const filterPanel = (onClose?: () => void) => (
    <StudyResourceFilterPanel
      onReset={resetFilters}
      onClose={onClose}
      facetGroups={MOCK_TEST_FACET_GROUPS}
      facetOptions={facetOptions}
      facetSelection={facetSelection}
      onFacetToggle={toggleFacet}
      onFacetClear={(key) => {
        setFacetSelection((previous) => ({ ...previous, [key]: [] }));
        setPage(1);
      }}
      chips={chips}
      activeCount={chips.length}
    />
  );

  return (
    <div className="min-h-screen bg-white text-[#0B1035]">
      <section className="border-b border-[#E4E7F2] bg-white">
        <div className="mx-auto flex w-full max-w-350 px-4 sm:px-6 min-[87.5rem]:px-0 flex-col gap-5 pb-8 pt-7">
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
            <span>Study Resources</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#0B1035]">Mock Tests</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-1.5">
              <h1 className="m-0 text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-[#0B1035] sm:text-4xl">
                Mock Tests
              </h1>
              <p className="m-0 max-w-2xl text-[15px] leading-normal text-[#5B6178] sm:text-base">
                Simulate exam conditions, check your score, and know what to
                improve next.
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
                placeholder="Search mock tests by subject"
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

      <div className="mx-auto flex w-full max-w-350 px-4 sm:px-6 min-[87.5rem]:px-0 flex-col gap-6 pb-14 pt-7 lg:flex-row lg:items-start lg:gap-6">
        <aside
          aria-label="Filters"
          className="hidden w-full shrink-0 lg:block lg:w-75"
        >
          {filterPanel()}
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
              {filterPanel(() => setShowMobileFilters(false))}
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
              <p className="order-last m-0 w-full text-[15px] text-[#5B6178] lg:order-first lg:w-auto" aria-live="polite">
                <strong className="text-[#0B1035]">
                  {total} {total === 1 ? "mock test" : "mock tests"}
                </strong>{" "}
                {chips.length ? "match your filters" : "across all levels and faculties"}
              </p>
              <button
                type="button"
                onClick={() => setShowMobileFilters(true)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#CDD2E4] bg-white px-4 text-sm font-semibold text-[#0B1035] transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433F5] lg:hidden"
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                Filters
                {chips.length > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2433F5] px-1.5 text-xs text-white">
                    {chips.length}
                  </span>
                )}
              </button>
              <label className="flex flex-1 items-center gap-2 text-sm text-[#5B6178] lg:flex-none">
                <span className="sr-only lg:not-sr-only">Sort by</span>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as MockTestSort);
                    setPage(1);
                  }}
                  className="h-11 min-w-0 flex-1 rounded-[10px] border border-[#CDD2E4] bg-white px-2.5 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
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
              className="mb-5 flex flex-wrap items-center gap-x-8 gap-y-5 rounded-2xl bg-[#2433F5] px-5 py-[22px] text-white sm:px-7 sm:py-6"
            >
              <div className="flex min-w-[260px] flex-[1_1_360px] flex-col gap-2">
                <span className="self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">
                  FEATURED TEST
                </span>
                <h2 className="m-0 text-[22px] font-bold leading-[1.2] text-white sm:text-[26px]">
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
                className="inline-flex h-12 items-center rounded-[10px] bg-white px-[22px] text-[15px] font-bold text-[#2433F5] no-underline transition-colors hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Start test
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
            searchQuery || courseFilter || countFacetSelection(facetSelection) ? (
              <EmptyState
                kind="mock-tests"
                title="No mock tests match these filters"
                body="Try removing a filter or searching for a different subject."
                action={{ label: "Clear all filters", icon: "clear", onClick: resetFilters }}
              />
            ) : (
              <EmptyState kind="mock-tests" title="No mock tests yet" body="New mock tests will appear here." />
            )
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(270px,100%),1fr))] gap-4 p-0">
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

          {!loading && !error && (
            <NotesPager
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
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
