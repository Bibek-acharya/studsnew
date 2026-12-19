/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import MyPostsPage from "./MyPostsPage";
import { myPostsApi, type Draft, type MyPost } from "@/services/myPostsApi";

jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: { id: 1, first_name: "Asha", last_name: "Rai" } }),
}));
jest.mock("@/services/myPostsApi", () => ({
  ...jest.requireActual("@/services/myPostsApi"),
  myPostsApi: {
    listPosts: jest.fn(), createPost: jest.fn(), updatePost: jest.fn(), deletePost: jest.fn(),
    toggleUpvote: jest.fn(), votePoll: jest.fn(), toggleSave: jest.fn(), listDrafts: jest.fn(), createDraft: jest.fn(),
    updateDraft: jest.fn(), deleteDraft: jest.fn(), publishDraft: jest.fn(), communities: jest.fn(),
    toggleJoin: jest.fn(), comments: jest.fn(), addComment: jest.fn(), deleteComment: jest.fn(), upload: jest.fn(),
  },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = myPostsApi as unknown as Record<string, jest.Mock>;

const post = (over: Partial<MyPost> = {}): MyPost => ({
  id: 9, createdAt: new Date().toISOString(), communityId: 1, communityName: "General", postType: "Tip", tags: ["neb"],
  title: "Revise in a week", content: "Start early", imageUrl: "", videoUrl: "", upvotes: 2, comments: 1,
  upvoted: false, saved: false, coinsAwarded: 0, isPoll: false, pollOptions: [], pollResults: {}, totalVotes: 0, votedOption: null, ...over,
});
const draft: Draft = { id: 4, updatedAt: new Date().toISOString(), communityId: 1, postType: "Question", title: "Half written", content: "", tags: [], imageUrl: "", videoUrl: "", pollOptions: [] };
const list = (posts: MyPost[], hasMore = false) => ({ posts, hasMore, totals: { posts: 7, upvotes: 31, comments: 12 } });

let root: Root;
let box: HTMLDivElement;

const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const button = (label: string) => {
  const found = Array.from(document.querySelectorAll("button")).filter(
    (b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label,
  );
  if (!found.length) throw new Error(`no button "${label}"`);
  return found[found.length - 1];
};
const click = async (label: string) => {
  await act(async () => { button(label).click(); });
  await flush();
};
const type = (selector: string, value: string) => {
  const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
};
const render = async () => {
  await act(async () => { root.render(<MyPostsPage />); });
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  api.listPosts.mockResolvedValue(list([post()]));
  api.listDrafts.mockResolvedValue([draft]);
  api.communities.mockResolvedValue([
    { id: 1, name: "General", isGeneral: true, isMember: false, members: 100 },
    { id: 2, name: "Science", isGeneral: false, isMember: true, members: 20 },
    { id: 3, name: "Management", isGeneral: false, isMember: false, members: 8 },
  ]);
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
  jest.useRealTimers();
});

describe("MyPostsPage", () => {
  it("shows the student's posts and the server totals", async () => {
    await render();
    expect(text()).toContain("Revise in a week");
    expect(text()).toContain("#neb");
    expect(text()).toContain("Asha Rai");
    for (const n of ["7", "31", "12"]) expect(text()).toContain(n);
  });

  it("debounces search into one request", async () => {
    jest.useFakeTimers();
    await render();
    api.listPosts.mockClear();
    type('input[type="search"]', "ch");
    type('input[type="search"]', "chem");
    await act(async () => { jest.advanceTimersByTime(400); });
    await flush();
    expect(api.listPosts).toHaveBeenCalledTimes(1);
    expect(api.listPosts).toHaveBeenCalledWith({ q: "chem", sort: "newest", communityId: null, page: 1 });
  });

  it("sorts on the server", async () => {
    await render();
    type('select[aria-label="Sort posts"]', "upvoted");
    await flush();
    expect(api.listPosts).toHaveBeenLastCalledWith({ q: "", sort: "upvoted", communityId: null, page: 1 });
  });

  it("filters by community and clears the filter", async () => {
    await render();
    await click("Show my posts in Science");
    expect(api.listPosts).toHaveBeenLastCalledWith({ q: "", sort: "newest", communityId: 2, page: 1 });
    await click("Clear filter");
    expect(api.listPosts).toHaveBeenLastCalledWith({ q: "", sort: "newest", communityId: null, page: 1 });
  });

  it("publishes a post and announces the coins", async () => {
    api.createPost.mockResolvedValue(post({ coinsAwarded: 5 }));
    await render();
    await click("Create a post");
    type("#composer-title", "  How do I revise?  ");
    type("#composer-tags", "NEB, #chem");
    await click("Publish");
    expect(api.createPost).toHaveBeenCalledWith({ communityId: 1, postType: "Discussion", title: "How do I revise?", content: "", tags: ["neb", "chem"], imageUrl: "", videoUrl: "", pollOptions: [] });
    expect(text()).toContain("Posted to General · +5 coins");
    expect(document.querySelector("#composer-title")).toBeNull();
  });

  it("does not mention coins when none were paid", async () => {
    api.createPost.mockResolvedValue(post());
    await render();
    await click("Create a post");
    type("#composer-title", "How do I revise?");
    await click("Publish");
    expect(text()).toContain("Posted to General");
    expect(text()).not.toContain("coins");
  });

  it("keeps the text on failure and does not upload the image twice", async () => {
    api.upload.mockResolvedValue("/uploads/forum/x.png");
    api.createPost.mockRejectedValueOnce(new Error("server said no")).mockResolvedValue(post());
    await render();
    await click("Create a post");
    type("#composer-title", "How do I revise?");
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    URL.createObjectURL = jest.fn(() => "blob:x");
    URL.revokeObjectURL = jest.fn();
    Object.defineProperty(input, "files", { value: [new File(["x"], "x.png", { type: "image/png" })] });
    await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
    await click("Publish");
    expect(text()).toContain("server said no");
    expect((document.querySelector("#composer-title") as HTMLInputElement).value).toBe("How do I revise?");
    await click("Publish");
    expect(api.upload).toHaveBeenCalledTimes(1);
    expect(api.createPost).toHaveBeenLastCalledWith(expect.objectContaining({ imageUrl: "/uploads/forum/x.png" }));
  });

  it("sends one request for a double click on Publish", async () => {
    let resolve: (p: MyPost) => void = () => {};
    api.createPost.mockReturnValue(new Promise((r) => { resolve = r; }));
    await render();
    await click("Create a post");
    type("#composer-title", "How do I revise?");
    const publish = button("Publish");
    await act(async () => { publish.click(); publish.click(); });
    expect(api.createPost).toHaveBeenCalledTimes(1);
    await act(async () => { resolve(post()); });
  });

  it("requires five characters to publish", async () => {
    await render();
    await click("Create a post");
    type("#composer-title", "Hey");
    expect(button("Publish").disabled).toBe(true);
    expect(button("Save draft").disabled).toBe(false);
  });

  it("refuses more than five tags before sending", async () => {
    await render();
    await click("Create a post");
    type("#composer-title", "How do I revise?");
    type("#composer-tags", "a,b,c,d,e,f");
    expect(text()).toContain("Up to 5 tags");
    expect(button("Publish").disabled).toBe(true);
  });

  it("offers only General and joined communities in the composer", async () => {
    await render();
    await click("Create a post");
    const options = Array.from(document.querySelectorAll("#composer-community option")).map((o) => o.textContent);
    expect(options).toEqual(["General", "Science"]);
  });

  it("saves a new draft and switches to Drafts", async () => {
    api.createDraft.mockResolvedValue(draft);
    await render();
    await click("Create a post");
    type("#composer-title", "Half written");
    await click("Save draft");
    expect(api.createDraft).toHaveBeenCalledTimes(1);
    expect(api.createPost).not.toHaveBeenCalled();
    expect(document.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain("Drafts");
  });

  it("publishes an edited draft by saving it first", async () => {
    api.updateDraft.mockResolvedValue(draft);
    api.publishDraft.mockResolvedValue(post({ coinsAwarded: 5 }));
    await render();
    await click("Drafts (1)");
    await click("Edit draft");
    type("#composer-title", "Fully written now");
    await click("Publish");
    expect(api.updateDraft).toHaveBeenCalledWith(4, expect.objectContaining({ title: "Fully written now", postType: "Question" }));
    expect(api.publishDraft).toHaveBeenCalledWith(4);
    expect(api.createPost).not.toHaveBeenCalled();
  });

  it("does not move a draft to General when its community is no longer joined", async () => {
    api.listDrafts.mockResolvedValue([{ ...draft, communityId: 3, title: "For management students" }]);
    await render();
    await click("Drafts (1)");
    await click("Edit draft");
    expect(text()).toContain("Choose where to post this");
    expect(button("Publish").disabled).toBe(true);
    expect(button("Save draft").disabled).toBe(true);
    type("#composer-community", "2");
    expect(button("Publish").disabled).toBe(false);
  });

  it("deletes a draft only after confirmation", async () => {
    api.deleteDraft.mockResolvedValue(undefined);
    await render();
    await click("Drafts (1)");
    await click("Delete draft");
    expect(api.deleteDraft).not.toHaveBeenCalled();
    await click("Delete");
    expect(api.deleteDraft).toHaveBeenCalledWith(4);
  });

  it("deletes a post only after confirmation", async () => {
    api.deletePost.mockResolvedValue(undefined);
    await render();
    await click("Delete post");
    await click("Cancel");
    expect(api.deletePost).not.toHaveBeenCalled();
    await click("Delete post");
    await click("Delete");
    expect(api.deletePost).toHaveBeenCalledWith(9);
  });

  it("edits a published post in the composer", async () => {
    api.updatePost.mockResolvedValue(post());
    await render();
    await click("Edit post");
    expect((document.querySelector("#composer-title") as HTMLInputElement).value).toBe("Revise in a week");
    expect(document.querySelector("#composer-community")).toBeNull();
    type("#composer-title", "Revise in two weeks");
    await click("Save changes");
    expect(api.updatePost).toHaveBeenCalledWith(9, expect.objectContaining({ title: "Revise in two weeks" }));
  });

  it("upvotes and saves through the server", async () => {
    api.toggleUpvote.mockResolvedValue(post({ upvotes: 3, upvoted: true }));
    api.toggleSave.mockResolvedValue(post({ saved: true }));
    await render();
    await click("Upvote");
    expect(button("Upvote").getAttribute("aria-pressed")).toBe("true");
    expect(button("Upvote").textContent).toContain("3");
    await click("Save post");
    expect(api.toggleSave).toHaveBeenCalledWith(9);
  });

  it("copies the public link on share", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await render();
    await click("Share post");
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/campus-forum/9`);
  });

  it("loads comments, adds one and deletes only the student's own after confirmation", async () => {
    api.comments.mockResolvedValue([
      { id: 7, userId: 1, userName: "Asha Rai", content: "my comment", createdAt: "", replies: 0 },
      { id: 8, userId: 2, userName: "Bibek", content: "their comment", createdAt: "", replies: 0 },
    ]);
    api.addComment.mockResolvedValue({ id: 10, userId: 1, userName: "Asha Rai", content: "thanks!", createdAt: "", replies: 0 });
    api.deleteComment.mockResolvedValue(undefined);
    await render();
    await click("Comments");
    expect(text()).toContain("their comment");
    expect(document.querySelectorAll('button[aria-label="Delete comment"]')).toHaveLength(1);
    type('input[aria-label="Write a comment"]', "thanks!");
    await click("Send");
    expect(api.addComment).toHaveBeenCalledWith(9, "thanks!");
    api.comments.mockResolvedValue([]);
    await act(async () => { Array.from(document.querySelectorAll<HTMLButtonElement>('button[aria-label="Delete comment"]')).pop()!.click(); });
    expect(api.deleteComment).not.toHaveBeenCalled();
    await click("Delete");
    expect(api.deleteComment).toHaveBeenCalledWith(7);
  });

  it("joins and leaves communities", async () => {
    api.toggleJoin.mockResolvedValue(undefined);
    await render();
    await click("Join Management");
    expect(api.toggleJoin).toHaveBeenCalledWith(3);
    await click("Leave Science");
    expect(api.toggleJoin).toHaveBeenCalledWith(2);
  });

  it("appends the next page on Load more", async () => {
    api.listPosts.mockResolvedValueOnce(list([post()], true)).mockResolvedValueOnce(list([post({ id: 10, title: "Older post" })]));
    await render();
    await click("Load more");
    expect(api.listPosts).toHaveBeenLastCalledWith({ q: "", sort: "newest", communityId: null, page: 2 });
    expect(text()).toContain("Revise in a week");
    expect(text()).toContain("Older post");
  });

  it("offers a retry when posts fail to load", async () => {
    api.listPosts.mockRejectedValueOnce(new Error("down"));
    await render();
    expect(text()).toContain("We couldn’t load your posts");
    await click("Try again");
    expect(text()).toContain("Revise in a week");
  });

  it("shows the empty states", async () => {
    api.listPosts.mockResolvedValue(list([]));
    api.listDrafts.mockResolvedValue([]);
    await render();
    expect(text()).toContain("You haven’t posted anything yet");
    await click("Drafts (0)");
    expect(text()).toContain("No drafts");
  });
});

describe("MyPostsPage video and poll", () => {
  const openComposer = async () => {
    await render();
    await click("Create a post");
    type("#composer-title", "Which stream should I pick?");
  };
  const pickFile = async (accept: string, file: File) => {
    const input = document.querySelector(`input[type="file"][accept="${accept}"]`) as HTMLInputElement;
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  };

  it("needs two filled options before a poll can be published, then sends them", async () => {
    api.createPost.mockResolvedValue(post());
    await openComposer();
    await click("Add poll");
    expect(button("Publish").disabled).toBe(true);
    type('input[aria-label="Poll option 1"]', "Science");
    expect(button("Publish").disabled).toBe(true);
    type('input[aria-label="Poll option 2"]', " Management ");
    expect(button("Publish").disabled).toBe(false);
    await click("Publish");
    expect(api.createPost).toHaveBeenCalledWith(expect.objectContaining({ pollOptions: ["Science", "Management"] }));
  });

  it("allows up to five options and never fewer than two", async () => {
    await openComposer();
    await click("Add poll");
    for (let i = 0; i < 3; i++) await click("Add option");
    expect(document.querySelectorAll('input[aria-label^="Poll option"]')).toHaveLength(5);
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.textContent?.trim() === "Add option")).toBe(false);
    await click("Remove option 5");
    await click("Remove option 4");
    await click("Remove option 3");
    expect(document.querySelectorAll('input[aria-label^="Poll option"]')).toHaveLength(2);
    expect(document.querySelector('button[aria-label="Remove option 2"]')).toBeNull();
  });

  it("removing the poll sends no options", async () => {
    api.createPost.mockResolvedValue(post());
    await openComposer();
    await click("Add poll");
    type('input[aria-label="Poll option 1"]', "A");
    type('input[aria-label="Poll option 2"]', "B");
    await click("Remove poll");
    await click("Publish");
    expect(api.createPost).toHaveBeenCalledWith(expect.objectContaining({ pollOptions: [] }));
  });

  it("uploads a chosen video once and publishes its URL", async () => {
    api.upload.mockResolvedValue("/uploads/forum/clip.mp4");
    api.createPost.mockRejectedValueOnce(new Error("nope")).mockResolvedValue(post());
    URL.createObjectURL = jest.fn(() => "blob:v");
    URL.revokeObjectURL = jest.fn();
    await openComposer();
    await pickFile("video/*", new File(["v"], "clip.mp4", { type: "video/mp4" }));
    expect(document.querySelector("video")).not.toBeNull();
    await click("Publish");
    await click("Publish");
    expect(api.upload).toHaveBeenCalledTimes(1);
    expect(api.createPost).toHaveBeenLastCalledWith(expect.objectContaining({ videoUrl: "/uploads/forum/clip.mp4" }));
  });

  it("rejects an oversized video before uploading", async () => {
    URL.createObjectURL = jest.fn(() => "blob:v");
    await openComposer();
    const big = new File(["v"], "big.mp4", { type: "video/mp4" });
    Object.defineProperty(big, "size", { value: 51 * 1024 * 1024 });
    await pickFile("video/*", big);
    expect(text()).toContain("Video must be 50 MB or smaller");
    expect(document.querySelector("video")).toBeNull();
  });

  it("keeps the poll and video when saved as a draft", async () => {
    api.createDraft.mockResolvedValue(draft);
    await openComposer();
    await click("Add poll");
    type('input[aria-label="Poll option 1"]', "A");
    type('input[aria-label="Poll option 2"]', "B");
    await click("Save draft");
    expect(api.createDraft).toHaveBeenCalledWith(expect.objectContaining({ pollOptions: ["A", "B"], videoUrl: "" }));
  });

  it("shows a poll on a post and records a vote", async () => {
    const poll = post({ isPoll: true, pollOptions: ["Science", "Management"], pollResults: {}, totalVotes: 0 });
    api.listPosts.mockResolvedValue(list([poll]));
    api.votePoll.mockResolvedValue({ ...poll, pollResults: { 0: 3, 1: 1 }, totalVotes: 4, votedOption: 0 });
    await render();
    expect(text()).toContain("Science");
    await click("Vote for Science");
    expect(api.votePoll).toHaveBeenCalledWith(9, 0);
    expect(text()).toContain("75%");
    expect(text()).toContain("4 votes");
  });

  it("does not offer a poll or video while editing a published post", async () => {
    await render();
    await click("Edit post");
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.textContent?.trim() === "Add poll")).toBe(false);
    expect(document.querySelector('input[type="file"][accept="video/*"]')).toBeNull();
  });
});

describe("MyPostsPage suggested communities", () => {
  const many = (n: number) =>
    [{ id: 1, name: "General", isGeneral: true, isMember: false, members: 100 }].concat(
      Array.from({ length: n }, (_, i) => ({ id: 10 + i, name: `Community ${i + 1}`, isGeneral: false, isMember: false, members: i })),
    );
  const joinButtons = () => Array.from(document.querySelectorAll('button[aria-label^="Join "]'));

  it("shows six at a time and loads six more on request", async () => {
    api.communities.mockResolvedValue(many(14));
    await render();
    expect(joinButtons()).toHaveLength(6);
    await click("Load more");
    expect(joinButtons()).toHaveLength(12);
    await click("Load more");
    expect(joinButtons()).toHaveLength(14);
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.textContent?.trim() === "Load more" && b.getAttribute("aria-label") === "Load more communities")).toBe(false);
  });

  it("offers no button when six or fewer are suggested", async () => {
    api.communities.mockResolvedValue(many(6));
    await render();
    expect(joinButtons()).toHaveLength(6);
    expect(document.querySelector('button[aria-label="Load more communities"]')).toBeNull();
  });

  it("keeps showing what was loaded after joining one", async () => {
    api.communities.mockResolvedValue(many(14));
    api.toggleJoin.mockResolvedValue({});
    await render();
    await click("Load more");
    await click("Join Community 1");
    expect(document.querySelector('button[aria-label="Load more communities"]')).not.toBeNull();
    expect(joinButtons().length).toBeGreaterThanOrEqual(11);
  });
});
