/**
 * @jest-environment jsdom
 */
jest.mock("../api", () => ({ apiRequest: jest.fn() }));

import { apiRequest } from "../api";
import { profileDocumentsApi, PROFILE_DOCUMENT_SLOTS } from "../profileDocumentsApi";

const request = apiRequest as jest.Mock;
const raw = { id: 3, file_name: "citizenship.pdf", file_size: 2048, type: "id", mime_type: "application/pdf", url: "/uploads/x.pdf", created_at: "2026-12-17T10:00:00Z" };

beforeEach(() => {
  request.mockReset();
  localStorage.clear();
});

describe("profileDocumentsApi", () => {
  it("lists documents", async () => {
    request.mockResolvedValue({ data: [raw] });
    expect(await profileDocumentsApi.list()).toEqual([{ id: 3, fileName: "citizenship.pdf", fileSize: 2048, type: "id", createdAt: "2026-12-17T10:00:00Z", status: "pending" }]);
    expect(request).toHaveBeenCalledWith("/api/v1/profile/documents");
  });

  it("reads a null list as empty", async () => {
    request.mockResolvedValue({ data: null });
    expect(await profileDocumentsApi.list()).toEqual([]);
  });

  it("uploads a file into a slot as form data", async () => {
    request.mockResolvedValue({ data: raw });
    const file = new File(["x"], "citizenship.pdf", { type: "application/pdf" });
    const doc = await profileDocumentsApi.upload(file, "id");
    const [path, options] = request.mock.calls[0];
    expect(path).toBe("/api/v1/profile/documents");
    expect(options.method).toBe("POST");
    expect((options.body as FormData).get("type")).toBe("id");
    expect((options.body as FormData).get("file")).toBeInstanceOf(File);
    expect(doc.id).toBe(3);
  });

  it("removes a document", async () => {
    request.mockResolvedValue({});
    await profileDocumentsApi.remove(3);
    expect(request).toHaveBeenCalledWith("/api/v1/profile/documents/3", { method: "DELETE" });
  });

  it("fetches the file with the session token", async () => {
    localStorage.setItem("token", "abc");
    const blob = new Blob(["%PDF"], { type: "application/pdf" });
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(blob) });
    (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
    expect(await profileDocumentsApi.fetchFile(3)).toBe(blob);
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8080/api/v1/profile/documents/3/file", expect.objectContaining({ headers: { Authorization: "Bearer abc" }, credentials: "include" }));
  });

  it("fails when the file can't be fetched", async () => {
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 });
    await expect(profileDocumentsApi.fetchFile(3)).rejects.toThrow("couldn’t open");
  });

  it("lists the five slots the profile asks for", () => {
    expect(PROFILE_DOCUMENT_SLOTS.map((s) => s.type)).toEqual(["id", "see", "hs", "char", "photo"]);
  });
});
