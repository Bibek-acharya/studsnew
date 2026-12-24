import { apiRequest } from "./api";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const BASE = "/api/v1/superadmin/students";

export type DocSlot = "id" | "see" | "hs" | "char" | "photo";
export interface StudentDoc { id: number; file_name: string; status: "pending" | "verified" | "rejected" }
export interface StudentReport { id: number; source: "feed" | "notes"; reason: string; detail: string; where: string; by: string; created_at: string; open: boolean }

export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  image_url: string;
  status: string;
  suspended_until: string | null;
  joined_at: string;
  last_login_at: string | null;
  completion: number;
  verified: boolean;
  level: string;
  programme: string;
  institution: string;
  province: string;
  district: string;
  docs: Partial<Record<DocSlot, StudentDoc>>;
  reports: StudentReport[];
  warnings: number;
}

export interface StudentDetail {
  student: Student;
  date_of_birth: string;
  gender: string;
  nationality: string;
  bio: string;
  preferences: { preferences?: Record<string, unknown> } | null;
  education: { id: number; level: string; institution_name: string; board_university: string; stream: string; start_year: string; end_year: string; grading_system: string; grade: string }[];
  notes: { id: number; created_at: string; by: string; text: string }[];
  warnings: { id: number; created_at: string; by: string; reason: string; body: string }[];
  activity: { title: string; kind: string; created_at: string }[];
}

export interface StudentMessage { id: number; kind: "email" | "notification"; title: string; audience: string; recipients: number; send_at: string; status: string }

export interface SendInput {
  kind: "email" | "notification";
  ids: number[];
  title: string;
  body: string;
  link: string;
  audience: string;
  skip_opt_out: boolean;
  send_at: string | null;
}

const get = async <T>(path: string) => (await apiRequest<{ data: T }>(`${BASE}${path}`)).data;
const post = async (path: string, body: unknown = {}) => {
  await apiRequest(`${BASE}${path}`, { method: "POST", body: JSON.stringify(body) });
};

export const studentAdminApi = {
  list: () => get<Student[]>(""),
  detail: (id: number) => get<StudentDetail>(`/${id}`),
  review: (id: number, approve: boolean, docId = 0) => post(`/${id}/documents/review`, { approve, doc_id: docId }),
  dismiss: (id: number) => post(`/${id}/reports/dismiss`),
  addNote: (id: number, text: string) => post(`/${id}/notes`, { text }),
  lift: (id: number) => post(`/${id}/lift`),
  warn: (ids: number[], reason: string, body: string) => post("/warn", { ids, reason, body }),
  suspend: (ids: number[], reason: string, days: number) => post("/suspend", { ids, reason, days }),
  remove: (ids: number[], reason: string) => post("/delete", { ids, reason }),
  messages: () => get<StudentMessage[]>("/messages"),
  send: (input: SendInput) => post("/messages", input),
  cancel: async (id: number) => {
    await apiRequest(`${BASE}/messages/${id}`, { method: "DELETE" });
  },
  /** Documents are private, so they are fetched with the session rather than linked to. */
  async document(studentId: number, docId: number): Promise<Blob> {
    const res = await fetch(`${API}${BASE}/${studentId}/documents/${docId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("superadmin_token") ?? ""}` },
      credentials: "include",
    });
    if (!res.ok) throw new Error("We couldn’t open that file.");
    return res.blob();
  },
};
