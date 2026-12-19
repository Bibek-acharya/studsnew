jest.mock("../api", () => ({ apiRequest: jest.fn() }));

import { apiRequest } from "../api";
import { myPostsApi } from "../myPostsApi";

const request = apiRequest as jest.Mock;
const F = "/api/v1/forum";
const input = { communityId: 3, postType: "Tip" as const, title: "A title", content: "Body", tags: ["neb"], imageUrl: "/uploads/forum/a.jpg", videoUrl: "", pollOptions: [] as string[] };
const wire = { community_id: 3, post_type: "Tip", title: "A title", content: "Body", tags: ["neb"], image_url: "/uploads/forum/a.jpg", video_url: "", poll_options: [] as string[] };
const rawPost = {
  id: 9, created_at: "2026-12-17T10:00:00Z", community: { id: 3, name: "Science" }, community_id: 3, post_type: "Tip", tags: ["neb"],
  title: "A title", content: "Body", image_url: "/uploads/forum/a.jpg", video_url: "", upvotes: 2, comment_count: 1, is_liked: true, is_saved: false,
};
const post = {
  id: 9, createdAt: "2026-12-17T10:00:00Z", communityId: 3, communityName: "Science", postType: "Tip", tags: ["neb"],
  title: "A title", content: "Body", imageUrl: "/uploads/forum/a.jpg", videoUrl: "", upvotes: 2, comments: 1, upvoted: true, saved: false, coinsAwarded: 0,
  isPoll: false, pollOptions: [], pollResults: {}, totalVotes: 0, votedOption: null,
};

beforeEach(() => request.mockReset());
const call = () => {
  const [path, options = {}] = request.mock.calls[0];
  return { path, method: options.method ?? "GET", body: typeof options.body === "string" ? JSON.parse(options.body) : options.body };
};

describe("myPostsApi", () => {
  it("lists posts with filters and maps totals", async () => {
    request.mockResolvedValue({ data: { posts: [rawPost], has_more: true, totals: { posts: 4, upvotes: 10, comments: 6 } } });
    const res = await myPostsApi.listPosts({ q: "a b", sort: "upvoted", communityId: 3, page: 2 });
    expect(call().path).toBe(`${F}/me/posts?q=a+b&sort=upvoted&community_id=3&page=2`);
    expect(res).toEqual({ posts: [post], hasMore: true, totals: { posts: 4, upvotes: 10, comments: 6 } });
  });

  it("reads null tags and a missing community", async () => {
    request.mockResolvedValue({ data: { posts: [{ id: 1, title: "old", tags: null }], has_more: false, totals: {} } });
    const res = await myPostsApi.listPosts({ q: "", sort: "newest", communityId: null, page: 1 });
    expect(call().path).toBe(`${F}/me/posts?sort=newest&page=1`);
    expect(res.posts[0]).toMatchObject({ tags: [], communityName: "", postType: "Discussion", upvotes: 0 });
    expect(res.totals).toEqual({ posts: 0, upvotes: 0, comments: 0 });
  });

  it("creates a post and reports coins", async () => {
    request.mockResolvedValue({ data: { ...rawPost, coins_awarded: 5 } });
    const res = await myPostsApi.createPost(input);
    expect(call()).toEqual({ path: `${F}/posts`, method: "POST", body: { ...wire, category: "General" } });
    expect(res.coinsAwarded).toBe(5);
  });

  it("updates only editable fields of a post", async () => {
    request.mockResolvedValue({ data: rawPost });
    await myPostsApi.updatePost(9, input);
    expect(call()).toEqual({ path: `${F}/posts/9`, method: "PUT", body: { title: "A title", content: "Body", post_type: "Tip", tags: ["neb"] } });
  });

  it.each([
    ["deletePost", () => myPostsApi.deletePost(9), `${F}/posts/9`, "DELETE"],
    ["deleteDraft", () => myPostsApi.deleteDraft(4), `${F}/me/drafts/4`, "DELETE"],
    ["deleteComment", () => myPostsApi.deleteComment(7), `${F}/comments/7`, "DELETE"],
    ["toggleJoin", () => myPostsApi.toggleJoin(3), `${F}/communities/3/join`, "POST"],
    ["toggleUpvote", () => myPostsApi.toggleUpvote(9), `${F}/posts/9/like`, "POST"],
    ["toggleSave", () => myPostsApi.toggleSave(9), `${F}/posts/9/save`, "POST"],
  ])("%s", async (_name, run, path, method) => {
    request.mockResolvedValue({ data: {} });
    await run();
    expect(call()).toMatchObject({ path, method });
  });

  it("handles drafts", async () => {
    const rawDraft = { id: 4, updated_at: "2026-12-17T10:00:00Z", ...wire };
    const draft = { id: 4, updatedAt: "2026-12-17T10:00:00Z", ...input };
    request.mockResolvedValue({ data: { drafts: [rawDraft] } });
    expect(await myPostsApi.listDrafts()).toEqual([draft]);
    request.mockReset();
    request.mockResolvedValue({ data: rawDraft });
    expect(await myPostsApi.createDraft(input)).toEqual(draft);
    expect(call()).toEqual({ path: `${F}/me/drafts`, method: "POST", body: wire });
    request.mockReset();
    request.mockResolvedValue({ data: rawDraft });
    await myPostsApi.updateDraft(4, input);
    expect(call()).toEqual({ path: `${F}/me/drafts/4`, method: "PUT", body: wire });
    request.mockReset();
    request.mockResolvedValue({ data: { ...rawPost, coins_awarded: 5 } });
    expect((await myPostsApi.publishDraft(4)).coinsAwarded).toBe(5);
    expect(call()).toMatchObject({ path: `${F}/me/drafts/4/publish`, method: "POST" });
  });

  it("sends a video and poll choices and reads a poll back", async () => {
    const withMedia = { ...input, videoUrl: "/uploads/forum/v.mp4", pollOptions: ["A", "B"] };
    request.mockResolvedValue({ data: rawPost });
    await myPostsApi.createPost(withMedia);
    expect(call().body).toMatchObject({ video_url: "/uploads/forum/v.mp4", poll_options: ["A", "B"] });
    request.mockReset();
    request.mockResolvedValue({
      data: { ...rawPost, is_poll: true, poll_options: '["A","B"]', poll_results: { 0: 2, 1: 1 }, total_votes: 3, voted_option: 1 },
    });
    expect(await myPostsApi.votePoll(9, 1)).toMatchObject({
      isPoll: true, pollOptions: ["A", "B"], pollResults: { 0: 2, 1: 1 }, totalVotes: 3, votedOption: 1,
    });
    expect(call()).toEqual({ path: `${F}/posts/9/poll/vote`, method: "POST", body: { option_index: 1 } });
  });

  it("reads older poll rows stored as objects, and bad poll data as no poll", async () => {
    request.mockResolvedValue({ data: { posts: [{ ...rawPost, is_poll: true, poll_options: '[{"text":"X","votes":0},{"text":"Y","votes":0}]' }, { ...rawPost, id: 10, poll_options: "not json" }], totals: {} } });
    const res = await myPostsApi.listPosts({ q: "", sort: "newest", communityId: null, page: 1 });
    expect(res.posts[0].pollOptions).toEqual(["X", "Y"]);
    expect(res.posts[1].pollOptions).toEqual([]);
  });

  it("maps communities", async () => {
    request.mockResolvedValue({ data: [{ id: 1, name: "General", is_general: true, is_member: false, member_count: 12 }] });
    expect(await myPostsApi.communities()).toEqual([{ id: 1, name: "General", isGeneral: true, isMember: false, members: 12 }]);
  });

  it("loads and adds comments", async () => {
    const raw = { id: 7, user_id: 1, user_name: "Asha Rai", content: "hi", created_at: "t", reply_count: 2 };
    const mapped = { id: 7, userId: 1, userName: "Asha Rai", content: "hi", createdAt: "t", replies: 2 };
    request.mockResolvedValue({ data: { comments: null, total_count: 0 } });
    expect(await myPostsApi.comments(9)).toEqual([]);
    request.mockReset();
    request.mockResolvedValue({ data: { comments: [raw] } });
    expect(await myPostsApi.comments(9)).toEqual([mapped]);
    request.mockReset();
    request.mockResolvedValue({ data: raw });
    expect(await myPostsApi.addComment(9, "hi")).toEqual(mapped);
    expect(call()).toEqual({ path: `${F}/posts/9/comments`, method: "POST", body: { content: "hi" } });
  });

  it("uploads one file as form data", async () => {
    request.mockResolvedValue({ data: { urls: ["/uploads/forum/x.png"] } });
    const file = new File(["x"], "x.png", { type: "image/png" });
    expect(await myPostsApi.upload(file)).toBe("/uploads/forum/x.png");
    expect(call().path).toBe(`${F}/upload`);
    expect((call().body as FormData).get("files")).toBeInstanceOf(File);
  });

  it("fails an upload that returns no url", async () => {
    request.mockResolvedValue({ data: { urls: [] } });
    await expect(myPostsApi.upload(new File(["x"], "x.png"))).rejects.toThrow();
  });
});
