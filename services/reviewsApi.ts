import { apiRequest } from "./api";

/** Which collection a review belongs to; the value is the API path segment. */
export type ReviewTarget = "study-resources" | "mock-tests";

export interface ReviewSummary {
  average: number;
  count: number;
  /** Index 0 is the number of 5-star ratings, index 4 the number of 1-star. */
  distribution: number[];
}

export interface ReviewEntry {
  id: number;
  stars: number;
  tags: string[];
  body: string;
  author: string;
  user_id?: number;
  created_at: string;
  mine: boolean;
}

export interface ReviewList {
  summary: ReviewSummary;
  reviews: ReviewEntry[];
  mine: ReviewEntry | null;
  tags: { positive: string[]; negative: string[] };
}

export type ReviewSort = "recent" | "highest" | "lowest";

export const REVIEW_MAX_CHARS = 300;

/** What the design offers, used when the list has not loaded yet. */
export const POSITIVE_TAGS = [
  "Clear explanations",
  "Well organised",
  "Exam-focused",
  "Easy to read",
  "Good examples",
];
export const NEGATIVE_TAGS = [
  "Missing topics",
  "Hard to read",
  "Has errors",
  "Outdated",
  "Too short",
];

const EMPTY_SUMMARY: ReviewSummary = { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] };

export function normalizeSummary(raw: unknown): ReviewSummary {
  const s = (raw ?? {}) as Partial<ReviewSummary>;
  const dist = Array.isArray(s.distribution) ? s.distribution.map(Number) : [];
  while (dist.length < 5) dist.push(0);
  return {
    average: Number(s.average ?? 0),
    count: Number(s.count ?? 0),
    distribution: dist.slice(0, 5),
  };
}

function normalizeEntry(raw: unknown): ReviewEntry {
  const e = (raw ?? {}) as Partial<ReviewEntry>;
  return {
    id: Number(e.id ?? 0),
    stars: Number(e.stars ?? 0),
    tags: Array.isArray(e.tags) ? e.tags.map(String) : [],
    body: String(e.body ?? ""),
    author: String(e.author ?? "Student"),
    created_at: String(e.created_at ?? ""),
    mine: Boolean(e.mine),
  };
}

function unwrap(res: unknown): Record<string, unknown> {
  const r = (res ?? {}) as { data?: unknown };
  return ((r.data ?? res) ?? {}) as Record<string, unknown>;
}

export const reviewsApi = {
  async list(
    target: ReviewTarget,
    id: number,
    options: { sort?: ReviewSort; page?: number; signal?: AbortSignal } = {},
  ): Promise<ReviewList> {
    const search = new URLSearchParams();
    if (options.sort && options.sort !== "recent") search.set("sort", options.sort);
    if (options.page && options.page > 1) search.set("page", String(options.page));
    const qs = search.toString();
    const res = unwrap(
      await apiRequest<unknown>(`/api/v1/${target}/${id}/reviews${qs ? `?${qs}` : ""}`, {
        signal: options.signal,
      }),
    );
    const tags = (res.tags ?? {}) as { positive?: string[]; negative?: string[] };
    return {
      summary: normalizeSummary(res.summary),
      reviews: Array.isArray(res.reviews) ? res.reviews.map(normalizeEntry) : [],
      mine: res.mine ? normalizeEntry(res.mine) : null,
      tags: {
        positive: tags.positive ?? POSITIVE_TAGS,
        negative: tags.negative ?? NEGATIVE_TAGS,
      },
    };
  },

  /** Create or edit the signed-in student's review. */
  async submit(
    target: ReviewTarget,
    id: number,
    input: { stars: number; tags: string[]; body: string },
  ): Promise<{ summary: ReviewSummary; mine: ReviewEntry | null }> {
    const res = unwrap(
      await apiRequest<unknown>(`/api/v1/${target}/${id}/reviews`, {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    );
    return {
      summary: res.summary ? normalizeSummary(res.summary) : EMPTY_SUMMARY,
      mine: res.mine ? normalizeEntry(res.mine) : null,
    };
  },

  async remove(target: ReviewTarget, id: number): Promise<ReviewSummary> {
    const res = unwrap(
      await apiRequest<unknown>(`/api/v1/${target}/${id}/reviews`, { method: "DELETE" }),
    );
    return normalizeSummary(res.summary);
  },
};
