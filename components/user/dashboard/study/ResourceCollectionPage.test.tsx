/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import ResourceCollectionPage from "./ResourceCollectionPage";
import { studyResourcesApi, type StudyResource } from "@/services/studyResourcesApi";
import { studyClassApi } from "@/services/studyClassApi";
import { bookmarkApi } from "@/services/bookmark.api";

jest.mock("@/services/studyResourcesApi", () => ({
  ...jest.requireActual("@/services/studyResourcesApi"),
  studyResourcesApi: {
    listSavedResources: jest.fn(),
    listMyUploads: jest.fn(),
    listStudyResourcesWithAccess: jest.fn(),
  },
}));
jest.mock("@/services/studyClassApi", () => ({
  ...jest.requireActual("@/services/studyClassApi"),
  studyClassApi: { get: jest.fn(), set: jest.fn() },
}));
jest.mock("@/services/bookmark.api", () => ({
  bookmarkApi: { getBookmarksByType: jest.fn(), createBookmark: jest.fn(), deleteBookmark: jest.fn() },
}));
jest.mock("@/components/studyResources/upload/UploadDialog", () => ({
  __esModule: true,
  default: ({ kind, onClose, onSaved }: { kind: string; onClose: () => void; onSaved: (r: unknown) => void }) => (
    <div role="dialog">
      <span>upload:{kind}</span>
      <button type="button" onClick={() => { onSaved({ id: 99 }); onClose(); }}>finish upload</button>
    </div>
  ),
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const res = studyResourcesApi as unknown as Record<string, jest.Mock>;
const cls = studyClassApi as unknown as Record<string, jest.Mock>;
const bm = bookmarkApi as unknown as Record<string, jest.Mock>;

const item = (over: Partial<StudyResource> = {}): StudyResource => ({
  id: 1, title: "Physics Notes", description: "", resource_type: "study-notes", course: "", year: "", file_name: "", file_url: "",
  file_size: 0, mime_type: "", downloads: 12, created_at: "2026-01-01T00:00:00Z", level: "Grade 12", faculty: "Science",
  subject: "Physics", rating: 4.5, reviews: 3, ...over,
});
const page = (items: StudyResource[]) => ({ items, total: items.length, page: 1, limit: 6, years: [], courses: [] });

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
const text = () => box.textContent ?? "";
const find = (label: string) => {
  const hits = Array.from(box.querySelectorAll("button,[role=tab]")).filter(
    (b) => b.getAttribute("aria-label") === label || b.textContent?.trim().startsWith(label),
  );
  if (!hits.length) throw new Error(`no control "${label}" in: ${text().slice(0, 300)}`);
  return hits[0] as HTMLElement;
};
const click = async (label: string) => { await act(async () => { find(label).click(); }); await flush(); };

async function mount() {
  await act(async () => { root.render(<ResourceCollectionPage kind="study-notes" />); });
  await flush();
}

beforeEach(() => {
  [res.listSavedResources, res.listMyUploads, res.listStudyResourcesWithAccess, cls.get, cls.set, bm.getBookmarksByType, bm.createBookmark, bm.deleteBookmark].forEach((m) => m.mockReset());
  cls.get.mockResolvedValue({ level: "Grade 12", faculty: "Science" });
  res.listSavedResources.mockResolvedValue([]);
  res.listMyUploads.mockResolvedValue([]);
  res.listStudyResourcesWithAccess.mockResolvedValue(page([item()]));
  bm.getBookmarksByType.mockResolvedValue([]);
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => { act(() => root.unmount()); box.remove(); });

describe("ResourceCollectionPage", () => {
  it("shows the class, tab counts and the recommended grid for that class", async () => {
    res.listSavedResources.mockResolvedValue([item({ id: 5, title: "Saved one" })]);
    res.listMyUploads.mockResolvedValue([item({ id: 6, approval_status: "pending_review" }), item({ id: 7, resource_type: "syllabus" })]);
    await mount();
    expect((box.querySelector("select") as HTMLSelectElement).value).toBe("Grade 12 · Science");
    expect(text()).toContain("Saved");
    expect(find("Saved").textContent).toContain("1");
    expect(find("My uploads").textContent).toContain("1"); // the syllabus upload is another page's
    expect(text()).toContain("Recommended for Grade 12 · Science");
    expect(text()).toContain("Physics Notes");
    expect(res.listStudyResourcesWithAccess).toHaveBeenCalledWith(
      expect.objectContaining({ type: "study-notes", sort: "popular", limit: 6, facets: { level: ["Grade 12"], faculty: ["Science"] } }),
      expect.objectContaining({ signedIn: false }),
    );
  });

  it("shows the empty saved state with an upload button", async () => {
    await mount();
    expect(text()).toContain("No bookmarked notes yet");
    expect(Array.from(box.querySelectorAll("a")).some((a) => a.getAttribute("href") === "/study-resources/study-notes")).toBe(true);
  });

  it("saving a recommended card creates the bookmark and refreshes the saved list", async () => {
    bm.createBookmark.mockResolvedValue({});
    bm.getBookmarksByType.mockResolvedValueOnce([]).mockResolvedValue([{ id: 40, item_id: 1 }]);
    res.listSavedResources.mockResolvedValueOnce([]).mockResolvedValue([item()]);
    await mount();
    await click("Save Physics Notes");
    expect(bm.createBookmark).toHaveBeenCalledWith(1, "study-resource");
    expect(find("Saved").textContent).toContain("1");
    expect(find("Remove Physics Notes from saved").getAttribute("aria-pressed")).toBe("true");
  });

  it("removing a saved card deletes its bookmark", async () => {
    bm.getBookmarksByType.mockResolvedValue([{ id: 40, item_id: 1 }]);
    bm.deleteBookmark.mockResolvedValue({});
    res.listSavedResources.mockResolvedValueOnce([item()]).mockResolvedValue([]);
    await mount();
    await click("Remove Physics Notes from saved");
    expect(bm.deleteBookmark).toHaveBeenCalledWith(40);
  });

  it("changing class saves it and re-queries the recommendations", async () => {
    cls.set.mockResolvedValue({ level: "Bachelor", faculty: "Law" });
    await mount();
    const select = box.querySelector("select") as HTMLSelectElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(select, "Bachelor · Law");
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await flush();
    expect(cls.set).toHaveBeenCalledWith({ level: "Bachelor", faculty: "Law" });
    expect(res.listStudyResourcesWithAccess).toHaveBeenLastCalledWith(
      expect.objectContaining({ facets: { level: ["Bachelor"], faculty: ["Law"] } }),
      expect.anything(),
    );
    expect(text()).toContain("Recommended for Bachelor · Law");
  });

  it("lists my uploads with their review state and the rejection reason", async () => {
    res.listMyUploads.mockResolvedValue([
      item({ id: 6, title: "Waiting", approval_status: "pending_review" }),
      item({ id: 8, title: "Declined", approval_status: "rejected", reject_reason: "Blurry scan" }),
      item({ id: 9, title: "Live", approval_status: "approved" }),
    ]);
    await mount();
    await click("My uploads");
    expect(text()).toContain("In review");
    expect(text()).toContain("Rejected");
    expect(text()).toContain("Blurry scan");
    expect(text()).toContain("Approved");
  });

  it("opens the upload dialog for this kind and lands on My uploads after saving", async () => {
    res.listMyUploads.mockResolvedValueOnce([]).mockResolvedValue([item({ id: 99, title: "Fresh", approval_status: "pending_review" })]);
    await mount();
    await click("Upload your notes");
    expect(text()).toContain("upload:study-notes");
    await click("finish upload");
    expect(text()).toContain("Fresh");
    expect(text()).toContain("In review");
  });

  it("offers a retry when the lists fail to load", async () => {
    res.listSavedResources.mockRejectedValueOnce(new Error("boom")).mockResolvedValue([item({ id: 5, title: "Back again" })]);
    await mount();
    expect(text()).toContain("boom");
    await click("Try again");
    expect(text()).not.toContain("boom");
  });
});
