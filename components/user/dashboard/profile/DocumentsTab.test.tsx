/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import DocumentsTab from "./DocumentsTab";
import { profileDocumentsApi, type ProfileDocument } from "@/services/profileDocumentsApi";

jest.mock("@/services/profileDocumentsApi", () => ({
  ...jest.requireActual("@/services/profileDocumentsApi"),
  profileDocumentsApi: { list: jest.fn(), upload: jest.fn(), remove: jest.fn(), fetchFile: jest.fn() },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = profileDocumentsApi as unknown as Record<string, jest.Mock>;

const doc = (over: Partial<ProfileDocument>): ProfileDocument => ({ id: 1, fileName: "see-marksheet.pdf", fileSize: 2048, type: "see", createdAt: "2026-12-10T10:00:00Z", status: "pending", ...over });

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const buttons = (label: string) => Array.from(document.querySelectorAll("button")).filter((b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);
const click = async (label: string, index = 0) => {
  const all = buttons(label);
  if (!all[index]) throw new Error(`no button "${label}" #${index}`);
  await act(async () => { all[index].click(); });
  await flush();
};
const pick = async (inputId: string, file: File) => {
  const input = document.getElementById(inputId) as HTMLInputElement;
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  await flush();
};
const render = async (list: ProfileDocument[]) => {
  api.list.mockResolvedValue(list);
  await act(async () => { root.render(<DocumentsTab />); });
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
});

describe("DocumentsTab", () => {
  it("lists the five documents with their status", async () => {
    await render([doc({}), doc({ id: 2, type: "hs", fileName: "grade12.pdf" })]);
    expect(text()).toContain("2 of 5 uploaded");
    for (const label of ["Citizenship or National ID", "SEE Marksheet", "Grade 12 Transcript", "Character Certificate", "Passport-size Photo"]) expect(text()).toContain(label);
    expect(text()).toContain("see-marksheet.pdf");
    expect(document.querySelectorAll("[data-status='uploaded']")).toHaveLength(2);
    expect(document.querySelectorAll("[data-status='missing']")).toHaveLength(3);
  });

  it("offers Upload for an empty slot and Replace, View and Remove for a filled one", async () => {
    await render([doc({})]);
    expect(buttons("View")).toHaveLength(1);
    expect(buttons("Remove")).toHaveLength(1);
    expect(text()).toContain("Replace");
    expect(text()).toContain("Upload");
  });

  it("uploads into the slot the row is for", async () => {
    api.upload.mockResolvedValue(doc({ id: 5, type: "id", fileName: "citizenship.pdf" }));
    await render([]);
    const file = new File(["x"], "citizenship.pdf", { type: "application/pdf" });
    await pick("doc-input-id", file);
    expect(api.upload).toHaveBeenCalledWith(file, "id");
    expect(text()).toContain("citizenship.pdf");
    expect(text()).toContain("1 of 5 uploaded");
  });

  it("replaces a file in its slot without leaving the old one on the page", async () => {
    api.upload.mockResolvedValue(doc({ id: 9, fileName: "new.pdf" }));
    await render([doc({})]);
    await pick("doc-input-see", new File(["x"], "new.pdf", { type: "application/pdf" }));
    expect(text()).toContain("new.pdf");
    expect(text()).not.toContain("see-marksheet.pdf");
    expect(text()).toContain("1 of 5 uploaded");
  });

  it("refuses other file types and big files before sending", async () => {
    await render([]);
    await pick("doc-input-id", new File(["x"], "page.html", { type: "text/html" }));
    expect(text()).toContain("Upload a PDF, JPG or PNG file");
    const big = new File(["x"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 11 * 1024 * 1024 });
    await pick("doc-input-id", big);
    expect(text()).toContain("10 MB");
    expect(api.upload).not.toHaveBeenCalled();
  });

  it("keeps the old file and says so when an upload fails", async () => {
    api.upload.mockRejectedValue(new Error("Failed to upload file"));
    await render([doc({})]);
    await pick("doc-input-see", new File(["x"], "new.pdf", { type: "application/pdf" }));
    expect(text()).toContain("Failed to upload file");
    expect(text()).toContain("see-marksheet.pdf");
  });

  it("sends one request while a slot is uploading", async () => {
    let resolve: (d: ProfileDocument) => void = () => {};
    api.upload.mockReturnValue(new Promise((r) => { resolve = r; }));
    await render([]);
    const file = new File(["x"], "a.pdf", { type: "application/pdf" });
    await pick("doc-input-id", file);
    await pick("doc-input-id", file);
    expect(api.upload).toHaveBeenCalledTimes(1);
    await act(async () => { resolve(doc({ type: "id" })); });
  });

  it("opens the file in a new tab after fetching it with the session", async () => {
    const blob = new Blob(["%PDF"], { type: "application/pdf" });
    api.fetchFile.mockResolvedValue(blob);
    const tab = { location: { href: "" }, close: jest.fn(), document: { title: "" } };
    const open = jest.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    URL.createObjectURL = jest.fn(() => "blob:abc");
    URL.revokeObjectURL = jest.fn();
    await render([doc({})]);
    await click("View");
    expect(open).toHaveBeenCalled();
    expect(api.fetchFile).toHaveBeenCalledWith(1);
    expect(tab.location.href).toBe("blob:abc");
    open.mockRestore();
  });

  it("closes the blank tab and reports it when the file can't be opened", async () => {
    api.fetchFile.mockRejectedValue(new Error("We couldn’t open that file. Please try again."));
    const tab = { location: { href: "" }, close: jest.fn(), document: { title: "" } };
    const open = jest.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    await render([doc({})]);
    await click("View");
    expect(tab.close).toHaveBeenCalled();
    expect(text()).toContain("couldn’t open that file");
    open.mockRestore();
  });

  it("tells the student when the browser blocked the new tab", async () => {
    const open = jest.spyOn(window, "open").mockReturnValue(null);
    await render([doc({})]);
    await click("View");
    expect(text()).toContain("Allow pop-ups");
    expect(api.fetchFile).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it("removes only after confirmation", async () => {
    api.remove.mockResolvedValue(undefined);
    await render([doc({})]);
    await click("Remove");
    expect(api.remove).not.toHaveBeenCalled();
    await click("Remove file");
    expect(api.remove).toHaveBeenCalledWith(1);
    expect(text()).not.toContain("see-marksheet.pdf");
    expect(text()).toContain("0 of 5 uploaded");
  });

  it("lists other documents separately, with View and Remove", async () => {
    await render([doc({ id: 7, type: "document", fileName: "scholarship-letter.pdf" })]);
    expect(text()).toContain("Other documents");
    expect(text()).toContain("scholarship-letter.pdf");
    expect(text()).toContain("0 of 5 uploaded");
    expect(buttons("View")).toHaveLength(1);
  });

  it("offers a retry when loading fails", async () => {
    api.list.mockRejectedValueOnce(new Error("down"));
    await act(async () => { root.render(<DocumentsTab />); });
    await flush();
    expect(text()).toContain("We couldn’t load your documents");
    api.list.mockResolvedValue([doc({})]);
    await click("Try again");
    expect(text()).toContain("see-marksheet.pdf");
  });
});
