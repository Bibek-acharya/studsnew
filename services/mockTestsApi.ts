import { apiRequest } from "./api";
import {
  appendFacetParams,
  parseFacetOptions,
  type FacetOptions,
  type FacetSelection,
} from "./catalogFacets";

/**
 * Mock tests are their own nested domain: a test owns questions, each question
 * owns options, and exactly one option per question is correct.
 *
 * The public DTOs below are mapped field-by-field on purpose — the answer key
 * is never part of them, so nothing correct can leak into the browser even if a
 * response carries extra fields. The scored attempt response is the only place
 * the key appears: it is returned after the server graded a submission, and it
 * also carries the student's own answer and the explanation so the result
 * screen can review each question.
 */

export interface MockTestOption {
  id: number;
  option_text: string;
}

export interface MockTestQuestion {
  id: number;
  question_text: string;
  /** Optional short label ("Kinematics"); empty when the author left it blank. */
  topic: string;
  options: MockTestOption[];
}

export interface PublicMockTest {
  id: number;
  title: string;
  description: string;
  course: string;
  year: string;
  duration_minutes: number | null;
  level?: string;
  faculty?: string;
  subject?: string;
  board?: string;
  test_type?: string;
  difficulty?: string;
  /** Named as the backend names it in the list DTO. */
  question_count: number;
  /** Average stars (0 when unrated) and the number of ratings. */
  rating: number;
  reviews: number;
  /** What a perfect attempt scores: one mark per question, no negative marking. */
  total_marks: number;
  attempts: number;
  created_at: string;
}

export interface PublicMockTestDetail extends PublicMockTest {
  /** Mean score of every attempt; absent until someone has taken the test. */
  average_percent?: number;
  questions: MockTestQuestion[];
}

export interface MockTestListPage {
  items: PublicMockTest[];
  total: number;
  page: number;
  limit: number;
}

export interface MockTestFilters {
  q?: string;
  course?: string;
  year?: string;
  facets?: FacetSelection;
  minRating?: number;
  page?: number;
  limit?: number;
  sort?: MockTestSort;
}

export type MockTestSort = "popular" | "newest" | "shortest" | "rating";

export interface MockTestListOptions {
  revalidate?: number;
}

/** One graded answer. The server decides whether the option was correct. */
export interface MockTestAnswer {
  question_id: number;
  option_id: number;
}

/**
 * One graded question from the submit response.
 *
 * The public paper detail never carries the answer key, so the review fields
 * below exist only here: they arrive AFTER the server graded an attempt, and
 * describe the questions that attempt answered. They stay optional because an
 * attempt stored before they existed replays without them, and the review
 * screen must tell "not recorded" from a real id rather than printing 0.
 */
export interface MockTestQuestionResult {
  question_id: number;
  is_correct: boolean;
  /** The option the student picked. */
  selected_option_id?: number;
  /** The option that was right; the review shows it only when the student was wrong. */
  correct_option_id?: number;
  /** The author's explanation, already rich-text sanitized by the backend. */
  explanation?: string;
}

export interface MockTestAttemptResult {
  test_id?: number;
  score: number;
  total_questions?: number;
  /** The backend scores out of 100 as `score_percent`. */
  score_percent: number;
  /** This attempt's place among the students who took the test today. */
  rank_today?: number;
  ranked_today?: number;
  results: MockTestQuestionResult[];
}

/**
 * Read the scored attempt response defensively. The percentage comes from the
 * backend's `score_percent`; when it is missing we recompute it from the score
 * and the question count the server also returned. Nothing is invented beyond
 * arithmetic on server-supplied numbers.
 */
export function normalizeMockTestAttemptResult(
  raw: unknown,
  fallbackTotal = 0,
): MockTestAttemptResult {
  const payload = (raw ?? {}) as Record<string, unknown>;
  const rawResults = Array.isArray(payload.results) ? payload.results : [];
  const results: MockTestQuestionResult[] = rawResults.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const result: MockTestQuestionResult = {
      question_id: Number(item.question_id ?? 0),
      is_correct: item.is_correct === true,
    };
    // Optional review fields: only a positive id is a real option, and only a
    // non-empty string is a real explanation. Everything else stays absent so
    // the view can distinguish "not recorded" from a value.
    const selected = Number(item.selected_option_id ?? 0);
    if (Number.isFinite(selected) && selected > 0) {
      result.selected_option_id = selected;
    }
    const correct = Number(item.correct_option_id ?? 0);
    if (Number.isFinite(correct) && correct > 0) {
      result.correct_option_id = correct;
    }
    if (typeof item.explanation === "string" && item.explanation.trim()) {
      result.explanation = item.explanation;
    }
    return result;
  });

  const score = Number(payload.score ?? 0);
  const total = Number(
    payload.total_questions ?? rawResults.length ?? fallbackTotal,
  );
  const reportedPercent = Number(payload.score_percent);
  const scorePercent = Number.isFinite(reportedPercent)
    ? reportedPercent
    : total > 0
      ? (score / total) * 100
      : 0;

  const result: MockTestAttemptResult = {
    score,
    total_questions: total,
    score_percent: scorePercent,
    results,
  };
  if (Number(payload.rank_today) > 0) {
    result.rank_today = Number(payload.rank_today);
    result.ranked_today = Number(payload.ranked_today);
  }
  if (payload.test_id !== undefined && payload.test_id !== null) {
    result.test_id = Number(payload.test_id);
  }
  return result;
}

// ─── Admin DTOs (include the answer key; superadmin-only endpoints) ──────────

export interface AdminMockTestOption {
  id?: number;
  option_text: string;
  is_correct: boolean;
}

export interface AdminMockTestQuestion {
  id?: number;
  question_text: string;
  explanation: string;
  /** Optional topic label; sent back on save so an edit never drops it. */
  topic?: string;
  options: AdminMockTestOption[];
}

export interface AdminMockTest {
  id: number;
  title: string;
  description: string;
  course: string;
  year: string;
  duration_minutes: number | null;
  is_published: boolean;
  level?: string;
  faculty?: string;
  subject?: string;
  board?: string;
  test_type?: string;
  difficulty?: string;
  attempts: number;
  /** Present on the list response; the detail response also carries questions. */
  question_count: number;
  created_at: string;
  questions: AdminMockTestQuestion[];
}

/** Nested create/update body: the whole document is saved in one request. */
export interface MockTestPayload {
  title: string;
  description: string;
  course: string;
  year: string;
  duration_minutes: number | null;
  is_published: boolean;
  level?: string;
  faculty?: string;
  subject?: string;
  board?: string;
  test_type?: string;
  difficulty?: string;
  questions: AdminMockTestQuestion[];
}

/** What the CSV import endpoint returns. */
export interface MockTestImportResult {
  questions: AdminMockTestQuestion[];
  errors: { row: number; message: string }[];
  skipped: number;
}

function superadminToken(): string | undefined {
  return (
    (typeof window !== "undefined"
      ? localStorage.getItem("superadmin_token")
      : null) ?? undefined
  );
}

function buildListPath(filters: MockTestFilters = {}): string {
  const search = new URLSearchParams();
  if (filters.q) search.set("q", filters.q);
  if (filters.course) search.set("course", filters.course);
  if (filters.year) search.set("year", filters.year);
  appendFacetParams(search, filters.facets);
  if (filters.minRating) search.set("min_rating", String(filters.minRating));
  if (filters.page) search.set("page", String(filters.page));
  if (filters.limit) search.set("limit", String(filters.limit));
  if (filters.sort) search.set("sort", filters.sort);
  const qs = search.toString();
  return `/api/v1/mock-tests${qs ? `?${qs}` : ""}`;
}

/** Keep only the public summary fields. */
export function toPublicMockTest(raw: unknown): PublicMockTest {
  const item = (raw ?? {}) as Record<string, unknown>;
  return {
    id: Number(item.id ?? 0),
    title: String(item.title ?? ""),
    description: String(item.description ?? ""),
    course: String(item.course ?? ""),
    year: String(item.year ?? ""),
    duration_minutes:
      item.duration_minutes === null || item.duration_minutes === undefined
        ? null
        : Number(item.duration_minutes),
    // The list DTO counts questions as `question_count`.
    level: String(item.level ?? ""),
    faculty: String(item.faculty ?? ""),
    subject: String(item.subject ?? ""),
    board: String(item.board ?? ""),
    test_type: String(item.test_type ?? ""),
    difficulty: String(item.difficulty ?? ""),
    rating: Number(item.rating ?? 0),
    reviews: Number(item.reviews ?? 0),
    question_count: Number(item.question_count ?? 0),
    total_marks: Number(item.total_marks ?? item.question_count ?? 0),
    attempts: Number(item.attempts ?? 0),
    created_at: String(item.created_at ?? ""),
  };
}

/** Keep questions and option text only — `is_correct` is dropped on purpose. */
export function toPublicMockTestQuestion(raw: unknown): MockTestQuestion {
  const question = (raw ?? {}) as Record<string, unknown>;
  const options = Array.isArray(question.options) ? question.options : [];
  return {
    id: Number(question.id ?? 0),
    question_text: String(question.question_text ?? question.text ?? ""),
    topic: String(question.topic ?? "").trim(),
    options: options.map((option) => {
      const value = (option ?? {}) as Record<string, unknown>;
      return {
        id: Number(value.id ?? 0),
        option_text: String(value.option_text ?? value.text ?? ""),
      };
    }),
  };
}

export function toPublicMockTestDetail(raw: unknown): PublicMockTestDetail {
  const detail = (raw ?? {}) as Record<string, unknown>;
  const questions = Array.isArray(detail.questions) ? detail.questions : [];
  return {
    ...toPublicMockTest(detail),
    ...(Number(detail.attempts) > 0 && { average_percent: Number(detail.average_percent ?? 0) }),
    questions: questions.map(toPublicMockTestQuestion),
  };
}

/** Accepts both accepted list envelopes and flattens them to a page. */
export function normalizeMockTestList(
  response: unknown,
  fallbackLimit = 20,
): MockTestListPage {
  if (!response || typeof response !== "object") {
    return { items: [], total: 0, page: 1, limit: fallbackLimit };
  }
  if (Array.isArray(response)) {
    const items = response.map(toPublicMockTest);
    return { items, total: items.length, page: 1, limit: fallbackLimit };
  }
  const envelope = response as {
    data?: unknown;
    total?: number;
    page?: number;
    limit?: number;
    mock_tests?: unknown[];
    tests?: unknown[];
  };
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  const rawItems = [
    ...(Array.isArray(envelope.mock_tests) ? envelope.mock_tests : []),
    ...(Array.isArray(data.mock_tests) ? data.mock_tests : []),
    ...(Array.isArray(data.tests) ? data.tests : []),
  ];
  const items = rawItems.map(toPublicMockTest);
  const total = Number(
    envelope.total ?? data.total ?? items.length,
  );
  return {
    items,
    total,
    page: Number(envelope.page ?? data.page ?? 1),
    limit: Number(envelope.limit ?? data.limit ?? fallbackLimit),
  };
}

function unwrapData(response: unknown): unknown {
  if (
    response &&
    typeof response === "object" &&
    !Array.isArray(response) &&
    "data" in (response as Record<string, unknown>)
  ) {
    return (response as { data: unknown }).data;
  }
  return response;
}

export interface MockTestProgress {
  taken: number;
  average_percent: number;
  best_percent: number;
  last: {
    attempt_id: number;
    test_id: number;
    title: string;
    score: number;
    total_questions: number;
    percent: number;
    at: string;
  } | null;
}

/** One graded run in the student's history. */
export interface MockTestHistoryItem {
  attemptId: number;
  testId: number;
  title: string;
  subject: string;
  difficulty: string;
  score: number;
  total: number;
  percent: number;
  at: string;
}

export const mockTestsApi = {
  /** Every graded run of the signed-in student, newest first. */
  async getMyHistory(): Promise<MockTestHistoryItem[]> {
    const raw = unwrapData(
      await apiRequest<unknown>("/api/v1/user/mock-test-history"),
    ) as { attempts?: Record<string, unknown>[] } | null;
    return (raw?.attempts ?? []).map((a) => ({
      attemptId: Number(a.attempt_id ?? 0),
      testId: Number(a.test_id ?? 0),
      title: String(a.title ?? "Mock test"),
      subject: String(a.subject ?? ""),
      difficulty: String(a.difficulty ?? ""),
      score: Number(a.score ?? 0),
      total: Number(a.total_questions ?? 0),
      percent: Number(a.percent ?? 0),
      at: String(a.at ?? ""),
    }));
  },

  /** One of the student's own past attempts, for answer review. */
  async getAttempt(
    testId: number | string,
    attemptId: number | string,
  ): Promise<MockTestAttemptResult> {
    const response = await apiRequest<unknown>(
      `/api/v1/mock-tests/${testId}/attempts/${attemptId}`,
    );
    return normalizeMockTestAttemptResult(unwrapData(response));
  },

  /** The signed-in student's own attempt count, average and latest run. */
  async getMyProgress(): Promise<MockTestProgress> {
    const raw = unwrapData(
      await apiRequest<unknown>("/api/v1/user/mock-test-progress"),
    ) as Partial<MockTestProgress> | null;
    return {
      taken: Number(raw?.taken ?? 0),
      average_percent: Number(raw?.average_percent ?? 0),
      best_percent: Number(raw?.best_percent ?? 0),
      last: raw?.last ?? null,
    };
  },

  // ─── Public (anonymous browsing) ──────────────────────────────────────────

  /** Option lists and counts for the filter panel (published tests only). */
  async getFacetOptions(
    options: { signal?: AbortSignal; levels?: string[]; faculties?: string[] } = {},
  ): Promise<FacetOptions> {
    const params = new URLSearchParams();
    options.levels?.forEach((level) => params.append("level", level));
    options.faculties?.forEach((faculty) => params.append("faculty", faculty));
    const res = await apiRequest<unknown>(
      `/api/v1/mock-tests/facets${params.size ? `?${params}` : ""}`,
      options.signal ? { signal: options.signal } : undefined,
    );
    return parseFacetOptions((res as { data?: unknown })?.data ?? res);
  },

  async listMockTests(
    filters: MockTestFilters = {},
    options: MockTestListOptions = {},
  ): Promise<MockTestListPage> {
    const path = buildListPath(filters);
    const response =
      options.revalidate !== undefined
        ? await apiRequest<unknown>(path, {
            next: { revalidate: options.revalidate },
          })
        : await apiRequest<unknown>(path);
    return normalizeMockTestList(response, filters.limit ?? 20);
  },

  async getMockTest(id: number | string): Promise<PublicMockTestDetail> {
    // A gated paper answers 401 to a visitor. The global auth-expired handler
    // would send them to the landing page; the runner sends them to login.
    const response = await apiRequest<unknown>(`/api/v1/mock-tests/${id}`, {
      suppressAuthExpired: true,
    });
    return toPublicMockTestDetail(unwrapData(response));
  },

  /**
   * Scores an attempt. Requires a logged-in user; the server grades it. An
   * expired session is left to the runner, which keeps the answers and offers
   * a login; the global handler would send the student to the landing page.
   */
  async submitMockTest(
    id: number | string,
    answers: MockTestAnswer[],
  ): Promise<MockTestAttemptResult> {
    const response = await apiRequest<unknown>(
      `/api/v1/mock-tests/${id}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ answers }),
        suppressAuthExpired: true,
      },
    );
    return normalizeMockTestAttemptResult(unwrapData(response), answers.length);
  },

  // ─── Superadmin ───────────────────────────────────────────────────────────

  async adminListMockTests(): Promise<AdminMockTest[]> {
    const response = await apiRequest<unknown>("/api/v1/admin/mock-tests", {
      authToken: superadminToken(),
    });
    const data = unwrapData(response);
    if (Array.isArray(data)) return data as AdminMockTest[];
    const list = (data ?? {}) as Record<string, unknown>;
    const items = list.mock_tests ?? list.tests;
    return Array.isArray(items) ? (items as AdminMockTest[]) : [];
  },

  async adminGetMockTest(id: number | string): Promise<AdminMockTest> {
    const response = await apiRequest<unknown>(
      `/api/v1/admin/mock-tests/${id}`,
      { authToken: superadminToken() },
    );
    return unwrapData(response) as AdminMockTest;
  },

  /** Saves the test with its full question/option tree. */
  async createMockTest(payload: MockTestPayload): Promise<AdminMockTest> {
    const response = await apiRequest<unknown>("/api/v1/admin/mock-tests", {
      method: "POST",
      body: JSON.stringify(payload),
      authToken: superadminToken(),
    });
    return unwrapData(response) as AdminMockTest;
  },

  /**
   * Parses a CSV question bank on the server. Nothing is saved: the editor
   * merges the returned questions into its draft and saves them with the test.
   */
  async importQuestions(file: File): Promise<MockTestImportResult> {
    const form = new FormData();
    form.append("file", file);
    const response = await apiRequest<unknown>("/api/v1/admin/mock-tests/import", {
      method: "POST",
      body: form,
      authToken: superadminToken(),
    });
    const data = (unwrapData(response) ?? {}) as Partial<MockTestImportResult>;
    return {
      questions: Array.isArray(data.questions) ? data.questions : [],
      errors: Array.isArray(data.errors) ? data.errors : [],
      skipped: Number(data.skipped ?? 0),
    };
  },

  async updateMockTest(
    id: number | string,
    payload: MockTestPayload,
  ): Promise<AdminMockTest> {
    const response = await apiRequest<unknown>(
      `/api/v1/admin/mock-tests/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
        authToken: superadminToken(),
      },
    );
    return unwrapData(response) as AdminMockTest;
  },

  async deleteMockTest(id: number | string): Promise<void> {
    await apiRequest(`/api/v1/admin/mock-tests/${id}`, {
      method: "DELETE",
      authToken: superadminToken(),
    });
  },
};
