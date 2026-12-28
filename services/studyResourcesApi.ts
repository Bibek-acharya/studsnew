import { apiRequest } from "./api";
import { fetchCourses } from "./course-api";
import type { ResourceAccess } from "./coinsApi";
import type { GlobalCourse } from "@/types/course";

export {
  STUDY_RESOURCE_API_TYPES,
  STUDY_RESOURCE_DOCUMENT_TYPES,
  STUDY_RESOURCE_VIDEO_TYPE,
  isVideoStudyResourceType,
} from "./studyResourceTypes";
export type { StudyResourceApiType } from "./studyResourceTypes";

import {
  STUDY_RESOURCE_VIDEO_TYPE,
  isVideoStudyResourceType,
} from "./studyResourceTypes";
import {
  appendFacetParams,
  parseFacetOptions,
  type FacetOptions,
  type FacetSelection,
} from "./catalogFacets";

export interface StudyResource {
  id: number;
  title: string;
  description: string;
  resource_type: string;
  course: string;
  year: string;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  downloads: number;
  created_at: string;
  /** Draft resources stay hidden from the public collections. */
  is_published?: boolean;
  /** Video lectures only: runtime in seconds. */
  duration_seconds?: number | null;
  /** Video lectures only: play counter. */
  views?: number;
  /** Average stars (0 when unrated) and how many ratings it rests on. */
  rating?: number;
  reviews?: number;
  /** "First L." of the uploader; empty for site-published material. */
  uploader?: string;
  uploaded_by?: number;
  /** Moderation state; only meaningful on the student's own uploads. */
  approval_status?: "pending_review" | "approved" | "rejected";
  reject_reason?: string;
  /** Catalogue facets; empty or absent means the resource is not tagged. */
  level?: string;
  faculty?: string;
  subject?: string;
  board?: string;
  language?: string;
  exam_type?: string;
  difficulty?: string;
  academic_year?: string;
  /** Document length in pages, 0/absent when unknown. */
  pages?: number;
  /** Suggested time for a model paper, in minutes. */
  exam_minutes?: number;
  /**
   * Per-resource coin state, present only while the gate is on.
   *
   * Its ABSENCE is the feature switch: with the gate off the list endpoint
   * sends no `access` block, `resolveResourceAccess` returns null for the item,
   * and the card renders exactly as it did before coins existed. Nothing in the
   * UI is told the gate is on, so the UI cannot turn it on either.
   */
  access?: ResourceAccess | null;
}

export interface StudyResourceListEnvelope {
  page: number;
  limit: number;
  total: number;
  study_resources: StudyResource[];
  /** Aggregated year values from the backend, when provided. */
  years?: string[];
  /** Aggregated course values from the backend, when provided. */
  courses?: string[];
}

export interface StudyResourcesResponse {
  success: boolean;
  data?: StudyResourceListEnvelope;
  total?: number;
  page?: number;
  limit?: number;
}

export interface StudyResourceFilters {
  q?: string;
  type?: string;
  course?: string;
  year?: string;
  /** Multi-value narrowing: OR within a facet, AND across facets. */
  facets?: FacetSelection;
  /** Minimum average rating, e.g. 4 or 4.5. */
  minRating?: number;
  /** Uploaded within: "week" | "month" | "3months" | "year". */
  date?: string;
  /** "newest" | "popular" | "pages" | "exam_year" | "subject" | "shortest" | "updated". */
  sort?: string;
  page?: number;
  limit?: number;
}

/** A normalized page of resources, safe to render without envelope guessing. */
export interface StudyResourcePage {
  items: StudyResource[];
  total: number;
  page: number;
  limit: number;
  years: string[];
  courses: string[];
}

export interface StudyResourceListOptions {
  /** ISR window, used only for public server-side fetches. */
  revalidate?: number;
}

/** Accept + size contract for the superadmin upload form, per resource type. */
export interface StudyResourceUploadRule {
  accept: string;
  maxBytes: number;
  maxLabel: string;
  /** Human hint rendered under the file input. */
  hint: string;
  /** Optional note, e.g. how the backend treats the uploaded file. */
  note?: string;
}

const DOCUMENT_UPLOAD_ACCEPT =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.zip,.rar,.7z,image/*";
// Kept in step with the backend's accepted source formats. Anything it can
// transcode is offered here, because the server normalizes the result.
const VIDEO_UPLOAD_ACCEPT =
  "video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-msvideo,video/ogg," +
  ".mp4,.webm,.mov,.m4v,.mkv,.avi,.ogv";

const DOCUMENT_UPLOAD_RULE: StudyResourceUploadRule = {
  accept: DOCUMENT_UPLOAD_ACCEPT,
  maxBytes: 20 * 1024 * 1024,
  maxLabel: "20 MB",
  hint: "pdf, doc, ppt, xls, txt, csv, zip, images",
};

const VIDEO_UPLOAD_RULE: StudyResourceUploadRule = {
  accept: VIDEO_UPLOAD_ACCEPT,
  maxBytes: 200 * 1024 * 1024,
  maxLabel: "200 MB",
  hint: "mp4, webm, mov, m4v, mkv, avi",
  note: "Uploads are normalized to a cross-platform MP4 when possible, so the lecture plays on current desktop, iOS and Android players.",
};

/** Video uploads are far larger than documents, so the limit follows the type. */
export function getStudyResourceUploadRule(
  type: string | undefined,
): StudyResourceUploadRule {
  return isVideoStudyResourceType(type)
    ? VIDEO_UPLOAD_RULE
    : DOCUMENT_UPLOAD_RULE;
}

export interface StudyResourceUploadInput {
  file: File;
  title: string;
  type: string;
  course?: string;
  year?: string;
  description?: string;
  /** Optional catalogue facets, sent as plain form fields. */
  facets?: StudyResourceFacetInput;
  /** Video lectures only. */
  durationSeconds?: number | null;
  /** false saves a draft; omitted means published. */
  isPublished?: boolean;
}

/** Facet fields an upload or an edit can carry. Empty values are omitted. */
export interface StudyResourceFacetInput {
  level?: string;
  faculty?: string;
  subject?: string;
  board?: string;
  language?: string;
  examType?: string;
  difficulty?: string;
  academicYear?: string;
  pages?: number | null;
  examMinutes?: number | null;
}

function appendStudyResourceFacets(
  form: FormData,
  facets: StudyResourceFacetInput | undefined,
): void {
  if (!facets) return;
  const text: Array<[string, string | undefined]> = [
    ["level", facets.level],
    ["faculty", facets.faculty],
    ["subject", facets.subject],
    ["board", facets.board],
    ["language", facets.language],
    ["exam_type", facets.examType],
    ["difficulty", facets.difficulty],
    ["academic_year", facets.academicYear],
  ];
  text.forEach(([name, value]) => {
    if (value?.trim()) form.append(name, value.trim());
  });
  const counts: Array<[string, number | null | undefined]> = [
    ["pages", facets.pages],
    ["exam_minutes", facets.examMinutes],
  ];
  counts.forEach(([name, value]) => {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) form.append(name, String(Math.round(n)));
  });
}

/**
 * Build the multipart body for POST /api/v1/admin/study-resources.
 * Empty optional fields are omitted so the backend keeps its defaults.
 */
export function buildStudyResourceUploadFormData(
  input: StudyResourceUploadInput,
): FormData {
  const form = new FormData();
  form.append("file", input.file);
  form.append("title", input.title.trim());
  form.append("type", input.type);
  if (input.course?.trim()) form.append("course", input.course.trim());
  if (input.year?.trim()) form.append("year", input.year.trim());
  if (input.description?.trim()) {
    form.append("description", input.description.trim());
  }
  appendStudyResourceFacets(form, input.facets);
  if (isVideoStudyResourceType(input.type)) {
    const seconds = Number(input.durationSeconds);
    if (Number.isFinite(seconds) && seconds > 0) {
      form.append("duration_seconds", String(Math.round(seconds)));
    }
  }
  if (typeof input.isPublished === "boolean") {
    form.append("is_published", String(input.isPublished));
  }
  return form;
}

/**
 * Builds the catalogue list URL.
 *
 * `signedIn` selects the path, and it is a parameter rather than something inferred
 * from the token so the CALLER states which catalogue it wants. Inferring it here would
 * mean a token that fails to attach silently downgrades a student to the public list —
 * and a public list means no access block, which means a card that offers a Download
 * the server will then refuse.
 */
function buildStudyResourceQuery(
  params: StudyResourceFilters,
  signedIn = false,
): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.type) search.set("type", params.type);
  if (params.course) search.set("course", params.course);
  if (params.year) search.set("year", params.year);
  appendFacetParams(search, params.facets);
  if (params.date) search.set("date", params.date);
  if (params.minRating) search.set("min_rating", String(params.minRating));
  if (params.sort) search.set("sort", params.sort);
  if (params.page) search.set("page", String(params.page));
  if (params.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  const path = signedIn ? "/api/v1/study-resources/access" : "/api/v1/study-resources";
  return `${path}${qs ? `?${qs}` : ""}`;
}

/**
 * Flatten the list envelope (plus its two accepted shapes) into a page the UI
 * can render directly, including the year/course facet values.
 */
export function normalizeStudyResourceList(
  response: StudyResourcesResponse | StudyResourcePage | null | undefined,
): StudyResourcePage {
  if (!response) {
    return { items: [], total: 0, page: 1, limit: 20, years: [], courses: [] };
  }
  if (!("data" in response) && "items" in response) {
    return response;
  }
  const envelope = (response as StudyResourcesResponse).data;
  const items = Array.isArray(envelope?.study_resources)
    ? envelope.study_resources
    : [];
  const years = Array.isArray(envelope?.years) ? envelope.years : [];
  const courses = Array.isArray(envelope?.courses) ? envelope.courses : [];
  const total =
    envelope?.total ??
    (response as StudyResourcesResponse).total ??
    items.length;
  return {
    items,
    total,
    page: envelope?.page ?? 1,
    limit: envelope?.limit ?? items.length,
    years,
    courses,
  };
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** Query name the backend reads the short-lived playback token from. */
export const STUDY_RESOURCE_PLAYBACK_TOKEN_PARAM = "pt";

/**
 * Inline (non-attachment) stream for the <video> player.
 *
 * The short-lived playback token travels as a `pt` query parameter because a
 * <video src> request cannot carry an Authorization header. Only that token is
 * ever accepted here — the normal session JWT is never placed in a URL, and no
 * blob/object URL is used (the range requests a player needs would break).
 */
export function getStudyResourceStreamUrl(
  id: number | string,
  playbackToken?: string | null,
): string {
  const base = `${API_BASE_URL}/api/v1/study-resources/${id}/stream`;
  const token = playbackToken?.trim();
  if (!token) return base;
  return `${base}?${STUDY_RESOURCE_PLAYBACK_TOKEN_PARAM}=${encodeURIComponent(token)}`;
}

export function getStudyResourceDownloadUrl(id: number | string): string {
  return `${API_BASE_URL}/api/v1/study-resources/${id}/download`;
}

/**
 * The document sample: the first few pages of a published PDF, inline.
 *
 * The route is PUBLIC by design — the buying decision should not need a
 * session, and the backend's guard is what it serves, not who asks: at most a
 * few pages, with at least one always withheld. So unlike the stream URL no
 * token travels here, and unlike the download URL nothing is charged. The
 * fetch → blob → object-URL detour (rather than pointing an iframe at the
 * route directly) is what lets the modal tell "too short to sample" (422)
 * from "not previewable" (404) from "the network dropped" — distinctions an
 * iframe's silent about:blank cannot make.
 */
export function getStudyResourcePreviewUrl(id: number | string): string {
  return `${API_BASE_URL}/api/v1/study-resources/${id}/preview`;
}

/**
 * The WHOLE document, for a student who already holds it. Returns null for any
 * refusal (not signed in, not unlocked, not a PDF, network) so the caller falls
 * back to the public sample; it never charges.
 */
export async function fetchStudyResourceFullDocument(
  id: number | string,
  options?: { signal?: AbortSignal },
): Promise<Blob | null> {
  const token = readStoredToken("user");
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/study-resources/${id}/view`, {
      signal: options?.signal,
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return response.ok ? await response.blob() : null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return null;
  }
}

/** The backend's machine-readable code for a PDF too short to sample. */
export const STUDY_RESOURCE_PREVIEW_UNAVAILABLE_CODE = "PREVIEW_UNAVAILABLE";

/**
 * Outcome of asking for a sample. `unavailable` is a normal state — a draft,
 * a non-PDF, a one-page document — not a failure: the modal shows the reason
 * and offers nothing to retry. `error` is the transient one and gets the
 * retry button. Mirrored on PlaybackAuthorization's shape for the same
 * reason: a refusal the UI must speak is not an exception.
 */
export type StudyResourcePreviewOutcome =
  | { status: "ok"; blobUrl: string; blob: Blob }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

export async function fetchStudyResourcePreview(
  id: number | string,
  options?: { signal?: AbortSignal },
): Promise<StudyResourcePreviewOutcome> {
  let response: Response;
  try {
    response = await fetch(getStudyResourcePreviewUrl(id), {
      signal: options?.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return {
      status: "error",
      message: "Could not load the preview. Check your connection and try again.",
    };
  }

  if (response.ok) {
    const blob = await response.blob();
    return { status: "ok", blobUrl: URL.createObjectURL(blob), blob };
  }

  let code: string | undefined;
  let message = "Preview not available for this resource.";
  try {
    const data = (await response.json()) as {
      code?: string;
      message?: string;
      error?: string;
    };
    code = data?.code;
    if (data?.message || data?.error) message = data.message || data.error || message;
  } catch {
    // A non-JSON refusal body keeps the default sentence.
  }

  if (
    response.status === 422 ||
    code === STUDY_RESOURCE_PREVIEW_UNAVAILABLE_CODE
  ) {
    return {
      status: "unavailable",
      message:
        "This document is too short to sample. Unlock it to read the whole thing.",
    };
  }
  return { status: "unavailable", message };
}

/** Short-lived credential the backend issues for one lecture's stream. */
export interface StudyResourcePlaybackToken {
  token: string;
  expires_at: string;
  /** Backend-provided stream path; informational, the player builds its own. */
  stream_url?: string;
}

/**
 * Outcome of asking for a playback token. A 401/403 is a normal outcome for a
 * signed-out visitor, not a failure — the player turns it into a login prompt.
 */
export type PlaybackAuthorization =
  | { status: "authorized"; token: StudyResourcePlaybackToken }
  | { status: "login-required"; message: string }
  | { status: "error"; message: string };

export interface PlaybackTokenOptions {
  /** Which stored session to authenticate as. Defaults to the user session. */
  session?: "user" | "superadmin";
}

const PLAYBACK_TOKEN_SKEW_MS = 5_000;

function readStoredToken(session: "user" | "superadmin"): string | undefined {
  if (typeof window === "undefined") return undefined;
  const key = session === "superadmin" ? "superadmin_token" : "token";
  return localStorage.getItem(key) ?? undefined;
}

/** A token is usable while it has not expired, allowing for clock skew. */
export function isPlaybackTokenFresh(
  expiresAt: string | null | undefined,
  nowMs: number = Date.now(),
  skewMs: number = PLAYBACK_TOKEN_SKEW_MS,
): boolean {
  if (!expiresAt) return false;
  const expiry = Date.parse(expiresAt);
  if (!Number.isFinite(expiry)) return false;
  return expiry - skewMs > nowMs;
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

function parsePlaybackToken(raw: unknown): PlaybackAuthorization {
  const payload = (unwrapData(raw) ?? {}) as Record<string, unknown>;
  const token = typeof payload.token === "string" ? payload.token.trim() : "";
  if (!token) {
    return {
      status: "error",
      message: "The playback token came back empty. Please try again.",
    };
  }
  const expiresAt =
    typeof payload.expires_at === "string" ? payload.expires_at : "";
  if (!isPlaybackTokenFresh(expiresAt)) {
    return {
      status: "error",
      message: "That playback link had already expired. Please try again.",
    };
  }
  return {
    status: "authorized",
    token: {
      token,
      expires_at: expiresAt,
      stream_url:
        typeof payload.stream_url === "string" ? payload.stream_url : undefined,
    },
  };
}

/**
 * Ask the backend for a playback token. The session JWT travels in the
 * Authorization header via apiRequest, and an expected 401 is reported as a
 * login-required result instead of tripping the global auth-expired handler.
 */
export async function requestStudyResourcePlaybackToken(
  id: number | string,
  options: PlaybackTokenOptions = {},
): Promise<PlaybackAuthorization> {
  const session = options.session ?? "user";
  try {
    const response = await apiRequest<unknown>(
      `/api/v1/study-resources/${id}/playback-token`,
      {
        method: "GET",
        authToken: readStoredToken(session),
        suppressAuthExpired: true,
      },
    );
    return parsePlaybackToken(response);
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 401 || status === 403) {
      return {
        status: "login-required",
        message: "Log in to watch this lecture.",
      };
    }
    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "Could not prepare this lecture for playback.",
    };
  }
}

export const studyResourcesApi = {
  /**
   * Public document/video catalog.
   *
   * Pass `signal` to let the caller cancel a request it no longer needs — the
   * debounced search on the collection pages uses it to drop superseded
   * requests. Server callers pass `revalidate` so the collection is cached.
   * The request line is unchanged; only cancellation and caching are added.
   */
  async listStudyResources(
    params: StudyResourceFilters = {},
    options: { signal?: AbortSignal; revalidate?: number } = {},
  ): Promise<StudyResourcesResponse> {
    const path = buildStudyResourceQuery(params);
    const init: RequestInit = {};
    if (options.signal) init.signal = options.signal;
    if (options.revalidate !== undefined) {
      init.next = { revalidate: options.revalidate };
    }
    return apiRequest<StudyResourcesResponse>(path, init);
  },

  /**
   * The catalogue WITH the coin access block, for a signed-in student.
   *
   * `GET /api/v1/study-resources/access` is a session-scoped twin of the public
   * catalogue, because the access block carries two per-user facts — whether this
   * student already holds the item, and how many included unlocks they have left —
   * and the public route discloses metadata only.
   *
   * **When `signedIn` is false this falls back to the public path** rather than
   * calling the session route and taking a 401. An anonymous visitor must still get a
   * catalogue; trading a missing access block for an error page would be a bad deal.
   *
   * The fallback is also what makes the ungated case free: with every gate off the
   * public list carries no `access` either, and `ResourceCard` renders exactly as it
   * did before this feature existed.
   */
  async listStudyResourcesWithAccess(
    params: StudyResourceFilters = {},
    options: { signal?: AbortSignal; signedIn?: boolean } = {},
  ): Promise<StudyResourcePage> {
    const signedIn = options.signedIn ?? true;
    const path = buildStudyResourceQuery(params, signedIn);
    const response = options.signal
      ? await apiRequest<StudyResourcesResponse>(path, { signal: options.signal })
      : await apiRequest<StudyResourcesResponse>(path);
    return normalizeStudyResourceList(response);
  },

  /**
   * Public video-lecture collection. Server callers pass `revalidate` so the
   * list is cached; client callers omit it and always hit the API.
   */
  async listVideoLectures(
    params: StudyResourceFilters = {},
    options: StudyResourceListOptions = {},
  ): Promise<StudyResourcePage> {
    const path = buildStudyResourceQuery({
      ...params,
      type: STUDY_RESOURCE_VIDEO_TYPE,
    });
    const response =
      options.revalidate !== undefined
        ? await apiRequest<StudyResourcesResponse>(path, {
            next: { revalidate: options.revalidate },
          })
        : await apiRequest<StudyResourcesResponse>(path);
    return normalizeStudyResourceList(response);
  },

  /**
   * The filter panel's option lists and counts for one collection (or every
   * collection when `type` is omitted). Public, and independent of the list so
   * a signed-in student gets the same options as a visitor.
   */
  async getFacetOptions(
    type?: string,
    options: {
      signal?: AbortSignal;
      revalidate?: number;
      /** Narrow the subject list to what these levels and faculties hold. */
      levels?: string[];
      faculties?: string[];
    } = {},
  ): Promise<FacetOptions> {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    options.levels?.forEach((level) => params.append("level", level));
    options.faculties?.forEach((faculty) => params.append("faculty", faculty));
    const qs = params.size ? `?${params}` : "";
    const init: RequestInit = {};
    if (options.signal) init.signal = options.signal;
    if (options.revalidate !== undefined) {
      init.next = { revalidate: options.revalidate };
    }
    const res = await apiRequest<unknown>(
      `/api/v1/study-resources/facets${qs}`,
      init,
    );
    const payload = res as { data?: unknown };
    return parseFacetOptions(payload?.data ?? res);
  },

  async getStudyResource(id: number | string): Promise<StudyResource> {
    const res = await apiRequest<unknown>(`/api/v1/study-resources/${id}`);
    const payload = res as { data?: StudyResource } | StudyResource;
    if (payload && typeof payload === "object" && "data" in payload) {
      return (payload as { data: StudyResource }).data;
    }
    return payload as StudyResource;
  },

  /** File a moderation report on a published resource (signed-in only). */
  async reportStudyResource(
    id: number | string,
    reason: string,
    details: string,
  ): Promise<void> {
    await apiRequest<unknown>(`/api/v1/study-resources/${id}/report`, {
      method: "POST",
      body: JSON.stringify({ reason, details }),
    });
  },

  /** Authorize playback of one lecture; a 401 comes back as login-required. */
  requestPlaybackToken: requestStudyResourcePlaybackToken,

  /** Distinct course names for filter/dropdowns, from one shared source. */
  async listCourseOptions(): Promise<string[]> {
    // Preferred: existing courses service.
    try {
      const result = await fetchCourses({ limit: 100 });
      const courses: GlobalCourse[] = Array.isArray(result)
        ? result
        : result.courses ?? [];
      const names = courses
        .map((c) => c.title || (c as unknown as { name?: string }).name || "")
        .map((n) => n.trim())
        .filter(Boolean);
      if (names.length > 0) return Array.from(new Set(names)).sort();
    } catch {
      // Fall through to the simple endpoint below.
    }
    const res = await apiRequest<unknown>("/api/v1/courses/simple");
    const payload = Array.isArray(res)
      ? res
      : (res as { data?: unknown }).data ?? [];
    const items = Array.isArray(payload) ? payload : [];
    const names = items
      .map(
        (item: unknown) =>
          typeof item === "string"
            ? item
            : (item as { name?: string; title?: string })?.name ||
              (item as { title?: string })?.title ||
              "",
      )
      .map((n: string) => n.trim())
      .filter(Boolean);
    return Array.from(new Set(names)).sort();
  },

  // ─── Student uploads ────────────────────────────────────────────────────────

  /** Submit a file for review. Arrives pending, unpublished and unpaid. */
  async submitStudyResource(form: FormData): Promise<StudyResource> {
    const res = await apiRequest<{ data?: StudyResource }>(
      "/api/v1/study-resources",
      { method: "POST", body: form },
    );
    return (res?.data ?? res) as StudyResource;
  },

  /** The signed-in student's own uploads, with their moderation state. */
  async listMyUploads(
    options: { signal?: AbortSignal } = {},
  ): Promise<StudyResource[]> {
    const res = await apiRequest<{
      data?: { study_resources?: StudyResource[] };
    }>("/api/v1/study-resources/mine?limit=100", { signal: options.signal });
    return res?.data?.study_resources ?? [];
  },

  /** The signed-in student's bookmarked resources of one type, newest save first. */
  async listSavedResources(
    type: string,
    options: { signal?: AbortSignal } = {},
  ): Promise<StudyResource[]> {
    const res = await apiRequest<{
      data?: { study_resources?: StudyResource[] };
    }>(
      `/api/v1/study-resources/saved?type=${encodeURIComponent(type)}&limit=100`,
      { signal: options.signal },
    );
    return res?.data?.study_resources ?? [];
  },

  /** Correct the details of a submission still in review. */
  async editMyUpload(
    id: number,
    patch: Partial<
      Pick<
        StudyResource,
        | "title"
        | "description"
        | "course"
        | "year"
        | "level"
        | "faculty"
        | "subject"
        | "board"
        | "language"
        | "exam_type"
        | "difficulty"
        | "academic_year"
        | "pages"
        | "exam_minutes"
      >
    >,
  ): Promise<StudyResource> {
    const res = await apiRequest<{ data?: StudyResource }>(
      `/api/v1/study-resources/${id}/mine`,
      { method: "PUT", body: JSON.stringify(patch) },
    );
    return (res?.data ?? res) as StudyResource;
  },

  // ─── Admin (superadmin) ─────────────────────────────────────────────────────

  async createStudyResource(form: FormData): Promise<StudyResource> {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("superadmin_token")
        : null;
    return apiRequest<StudyResource>("/api/v1/admin/study-resources", {
      method: "POST",
      body: form,
      authToken: token ?? undefined,
    });
  },

  /** One server-side page of the admin list, optionally narrowed by type and status. */
  async adminListStudyResourcesPage(
    page: number,
    limit: number,
    type?: string,
    status?: string,
  ): Promise<{ items: StudyResource[]; total: number }> {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (type) qs.set("type", type);
    if (status) qs.set("status", status);
    const res = await apiRequest<{
      data?: { study_resources?: StudyResource[]; total?: number };
    }>(`/api/v1/admin/study-resources?${qs}`, {
      authToken:
        (typeof window !== "undefined"
          ? localStorage.getItem("superadmin_token")
          : null) ?? undefined,
    });
    const d = (res as { data?: { study_resources?: StudyResource[]; total?: number } }).data;
    return { items: d?.study_resources ?? [], total: d?.total ?? 0 };
  },

  async adminListStudyResources(): Promise<StudyResource[]> {
    const res = await apiRequest<{
      data?: { study_resources?: StudyResource[] } | StudyResource[];
    }>("/api/v1/admin/study-resources", {
      authToken:
        (typeof window !== "undefined"
          ? localStorage.getItem("superadmin_token")
          : null) ?? undefined,
    });
    if (Array.isArray(res)) return res;
    return (res as { data?: { study_resources?: StudyResource[] } })
      .data?.study_resources ?? [];
  },

  async updateStudyResource(
    id: number,
    data: Partial<
      Pick<
        StudyResource,
        | "title"
        | "resource_type"
        | "course"
        | "year"
        | "description"
        | "level"
        | "faculty"
        | "subject"
        | "board"
        | "language"
        | "exam_type"
        | "difficulty"
        | "academic_year"
        | "pages"
        | "exam_minutes"
        // Video lectures: publish state and runtime.
        | "is_published"
        | "duration_seconds"
      >
    >,
  ): Promise<StudyResource> {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("superadmin_token")
        : null;
    return apiRequest<StudyResource>(`/api/v1/admin/study-resources/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
      authToken: token ?? undefined,
    });
  },

  /** Replace the file of an existing resource (metadata already saved via PUT). */
  async replaceStudyResourceFile(
    id: number,
    form: FormData,
  ): Promise<StudyResource> {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("superadmin_token")
        : null;
    return apiRequest<StudyResource>(
      `/api/v1/admin/study-resources/${id}/file`,
      {
        method: "POST",
        body: form,
        authToken: token ?? undefined,
      },
    );
  },

  async deleteStudyResource(id: number): Promise<void> {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("superadmin_token")
        : null;
    await apiRequest(`/api/v1/admin/study-resources/${id}`, {
      method: "DELETE",
      authToken: token ?? undefined,
    });
  },
};
