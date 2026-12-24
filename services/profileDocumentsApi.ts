import { apiRequest } from "./api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export type ProfileDocumentType = "id" | "see" | "hs" | "char" | "photo" | "other";

/** The documents the profile asks for, one file each. Order is display order. */
export const PROFILE_DOCUMENT_SLOTS: { type: Exclude<ProfileDocumentType, "other">; label: string }[] = [
  { type: "id", label: "Citizenship or National ID" },
  { type: "see", label: "SEE Marksheet" },
  { type: "hs", label: "Grade 12 Transcript" },
  { type: "char", label: "Character Certificate" },
  { type: "photo", label: "Passport-size Photo" },
];

export interface ProfileDocument {
  id: number;
  fileName: string;
  fileSize: number;
  type: string;
  createdAt: string;
  status: string;
}

// Wire objects are read field by field in the mapper below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const toDocument = (d: Raw): ProfileDocument => ({
  id: d.id,
  fileName: d.file_name ?? "",
  fileSize: d.file_size ?? 0,
  type: d.type ?? "other",
  createdAt: d.created_at ?? "",
  status: d.status ?? "pending",
});

export const profileDocumentsApi = {
  async list(): Promise<ProfileDocument[]> {
    const res = await apiRequest<{ data: Raw[] | null }>("/api/v1/profile/documents");
    return (res.data ?? []).map(toDocument);
  },
  /** Uploading to a slot replaces whatever file was there. */
  async upload(file: File, type: ProfileDocumentType): Promise<ProfileDocument> {
    const form = new FormData();
    form.append("file", file);
    form.append("type", type);
    const res = await apiRequest<{ data: Raw }>("/api/v1/profile/documents", { method: "POST", body: form });
    return toDocument(res.data);
  },
  async remove(id: number): Promise<void> {
    await apiRequest(`/api/v1/profile/documents/${id}`, { method: "DELETE" });
  },
  /** The file itself. It is private, so it is fetched with the session rather than linked to. */
  async fetchFile(id: number): Promise<Blob> {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") || sessionStorage.getItem("token") : null;
    const res = await fetch(`${API_BASE_URL}/api/v1/profile/documents/${id}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) throw new Error("We couldn’t open that file. Please try again.");
    return res.blob();
  },
};
