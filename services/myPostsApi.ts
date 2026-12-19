import { apiRequest } from "./api";

const BASE = "/api/v1/forum";

export type PostType = "Discussion" | "Question" | "Tip" | "Resource";
export const POST_TYPES: PostType[] = ["Discussion", "Question", "Tip", "Resource"];
export type PostSort = "newest" | "upvoted" | "discussed";

export interface MyPost {
  id: number;
  createdAt: string;
  communityId: number;
  communityName: string;
  postType: PostType;
  tags: string[];
  title: string;
  content: string;
  imageUrl: string;
  videoUrl: string;
  upvotes: number;
  comments: number;
  upvoted: boolean;
  saved: boolean;
  coinsAwarded: number;
  /** Poll posts: the choices, tallies per choice index, and the caller's vote. */
  isPoll: boolean;
  pollOptions: string[];
  pollResults: Record<number, number>;
  totalVotes: number;
  votedOption: number | null;
}

export interface PostInput {
  communityId: number;
  postType: PostType;
  title: string;
  content: string;
  tags: string[];
  imageUrl: string;
  videoUrl: string;
  /** Two to five choices makes the post a poll; empty is a plain post. */
  pollOptions: string[];
}

export interface Draft extends PostInput {
  id: number;
  updatedAt: string;
}

export interface PostTotals {
  posts: number;
  upvotes: number;
  comments: number;
}

export interface Community {
  id: number;
  name: string;
  isGeneral: boolean;
  isMember: boolean;
  members: number;
}

export interface PostComment {
  id: number;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
  replies: number;
}

// Wire objects are read field by field in the mappers below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;
type Envelope<T> = { data: T };

/** A post's poll_options is a JSON string of strings (older rows: {text} objects). */
function parsePollOptions(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((o) => (typeof o === "string" ? o : String((o as { text?: string })?.text ?? ""))).filter(Boolean);
  } catch {
    return [];
  }
}

const toPost = (p: Raw): MyPost => ({
  id: p.id,
  createdAt: p.created_at ?? "",
  communityId: p.community_id ?? 0,
  communityName: p.community?.name ?? "",
  postType: POST_TYPES.includes(p.post_type) ? p.post_type : "Discussion",
  tags: p.tags ?? [],
  title: p.title ?? "",
  content: p.content ?? "",
  imageUrl: p.image_url ?? "",
  videoUrl: p.video_url ?? "",
  upvotes: p.upvotes ?? 0,
  comments: p.comment_count ?? 0,
  upvoted: Boolean(p.is_liked),
  saved: Boolean(p.is_saved),
  coinsAwarded: p.coins_awarded ?? 0,
  isPoll: Boolean(p.is_poll),
  pollOptions: parsePollOptions(p.poll_options),
  pollResults: p.poll_results ?? {},
  totalVotes: p.total_votes ?? 0,
  votedOption: typeof p.voted_option === "number" ? p.voted_option : null,
});

const toDraft = (d: Raw): Draft => ({
  id: d.id,
  updatedAt: d.updated_at ?? "",
  communityId: d.community_id ?? 0,
  postType: POST_TYPES.includes(d.post_type) ? d.post_type : "Discussion",
  title: d.title ?? "",
  content: d.content ?? "",
  tags: d.tags ?? [],
  imageUrl: d.image_url ?? "",
  videoUrl: d.video_url ?? "",
  pollOptions: Array.isArray(d.poll_options) ? d.poll_options : [],
});

const toComment = (c: Raw): PostComment => ({
  id: c.id,
  userId: c.user_id,
  userName: (c.user_name ?? "").trim() || "Student",
  content: c.content ?? "",
  createdAt: c.created_at ?? "",
  replies: c.reply_count ?? 0,
});

const wire = (input: PostInput) => ({
  community_id: input.communityId,
  post_type: input.postType,
  title: input.title,
  content: input.content,
  tags: input.tags,
  image_url: input.imageUrl,
  video_url: input.videoUrl,
  poll_options: input.pollOptions,
});

const send = <T>(path: string, method: string, body?: unknown) =>
  apiRequest<Envelope<T>>(`${BASE}${path}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }).then((res) => res.data);

export const myPostsApi = {
  async listPosts(query: { q: string; sort: PostSort; communityId: number | null; page: number }) {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    params.set("sort", query.sort);
    if (query.communityId) params.set("community_id", String(query.communityId));
    params.set("page", String(query.page));
    const data = await send<Raw>(`/me/posts?${params}`, "GET");
    return {
      posts: ((data.posts ?? []) as Raw[]).map(toPost),
      hasMore: Boolean(data.has_more),
      totals: {
        posts: data.totals?.posts ?? 0,
        upvotes: data.totals?.upvotes ?? 0,
        comments: data.totals?.comments ?? 0,
      } as PostTotals,
    };
  },
  createPost: (input: PostInput) => send<Raw>("/posts", "POST", { ...wire(input), category: "General" }).then(toPost),
  updatePost: (id: number, input: PostInput) =>
    send<Raw>(`/posts/${id}`, "PUT", {
      title: input.title,
      content: input.content,
      post_type: input.postType,
      tags: input.tags,
    }).then(toPost),
  deletePost: (id: number) => send<unknown>(`/posts/${id}`, "DELETE"),
  toggleUpvote: (id: number) => send<Raw>(`/posts/${id}/like`, "POST").then(toPost),
  votePoll: (id: number, optionIndex: number) =>
    send<Raw>(`/posts/${id}/poll/vote`, "POST", { option_index: optionIndex }).then(toPost),
  toggleSave: (id: number) => send<Raw>(`/posts/${id}/save`, "POST").then(toPost),

  listDrafts: () => send<Raw>("/me/drafts", "GET").then((d) => ((d.drafts ?? []) as Raw[]).map(toDraft)),
  createDraft: (input: PostInput) => send<Raw>("/me/drafts", "POST", wire(input)).then(toDraft),
  updateDraft: (id: number, input: PostInput) => send<Raw>(`/me/drafts/${id}`, "PUT", wire(input)).then(toDraft),
  deleteDraft: (id: number) => send<unknown>(`/me/drafts/${id}`, "DELETE"),
  publishDraft: (id: number) => send<Raw>(`/me/drafts/${id}/publish`, "POST").then(toPost),

  communities: () =>
    send<Raw[] | null>("/communities", "GET").then((list) =>
      (list ?? []).map(
        (c): Community => ({
          id: c.id,
          name: c.name,
          isGeneral: Boolean(c.is_general),
          isMember: Boolean(c.is_member),
          members: c.member_count ?? 0,
        }),
      ),
    ),
  toggleJoin: (id: number) => send<unknown>(`/communities/${id}/join`, "POST"),

  comments: (postId: number) =>
    send<Raw>(`/posts/${postId}/comments?limit=50`, "GET").then((d) => ((d.comments ?? []) as Raw[]).map(toComment)),
  addComment: (postId: number, content: string) =>
    send<Raw>(`/posts/${postId}/comments`, "POST", { content }).then(toComment),
  deleteComment: (id: number) => send<unknown>(`/comments/${id}`, "DELETE"),

  async upload(file: File): Promise<string> {
    const form = new FormData();
    form.append("files", file);
    const res = await apiRequest<Envelope<{ urls?: string[] }>>(`${BASE}/upload`, { method: "POST", body: form });
    const url = res.data?.urls?.[0];
    if (!url) throw new Error("The file could not be uploaded");
    return url;
  },
};
