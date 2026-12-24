import { apiRequest } from "./api";

export type SessionMode = "online" | "phone" | "in_person";

export interface CounsellingSession {
  id: number;
  source: "platform" | "college";
  topic: string;
  college: string;
  mode: string;
  date: string;
  time: string;
  status: string;
  meetingLink: string;
  venue: string;
  notes: string;
  phone: string;
  staffNotes: string;
  declineReason: string;
  rating: number;
  upcoming: boolean;
  canReschedule: boolean;
  canCancel: boolean;
}

export interface BookingInput {
  topic: string;
  mode: SessionMode;
  date: string;
  time: string;
  notes: string;
  phone: string;
}

// Wire objects are read field by field in the mapper below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const toSession = (s: Raw): CounsellingSession => ({
  id: s.id,
  source: s.source === "college" ? "college" : "platform",
  topic: s.topic ?? "",
  college: s.college ?? "",
  mode: s.mode ?? "",
  date: s.date ?? "",
  time: s.time ?? "",
  status: s.status ?? "",
  meetingLink: s.meeting_link ?? "",
  venue: s.venue ?? "",
  notes: s.notes ?? "",
  phone: s.phone ?? "",
  staffNotes: s.staff_notes ?? "",
  declineReason: s.decline_reason ?? "",
  rating: s.rating ?? 0,
  upcoming: Boolean(s.upcoming),
  canReschedule: Boolean(s.can_reschedule),
  canCancel: Boolean(s.can_cancel),
});

const BASE = "/api/v1/me/counselling";
const post = (path: string, body: unknown, method = "POST") =>
  apiRequest(`${BASE}${path}`, { method, body: JSON.stringify(body) }).then(() => undefined);

export const counsellingSessionsApi = {
  async list(): Promise<CounsellingSession[]> {
    const res = await apiRequest<{ data: { sessions: Raw[] | null } }>(`${BASE}/sessions`);
    return (res.data.sessions ?? []).map(toSession);
  },
  book: (input: BookingInput) => post("/sessions", input),
  reschedule: (id: number, input: BookingInput) => post(`/sessions/${id}`, input, "PUT"),
  cancel: (session: Pick<CounsellingSession, "id" | "source">, reason: string) =>
    session.source === "college" ? post(`/college-bookings/${session.id}/cancel`, {}) : post(`/sessions/${session.id}/cancel`, { reason }),
  rate: (id: number, rating: number) => post(`/sessions/${id}/rating`, { rating }),
};

export interface StaffBooking {
  user_id?: number;
  id: number;
  student_name: string;
  student_email: string;
  student_phone: string;
  student_notes: string;
  interested_course: string;
  topic: string;
  session_mode: string;
  session_date: string;
  session_time: string;
  status: string;
  meeting_link: string;
  venue: string;
  staff_notes: string;
  cancel_reason: string;
  decline_reason: string;
  rating: number;
}

const ADMIN = "/api/v1/admin/counselling/bookings";
const act = (id: number, action: string, body: unknown) =>
  apiRequest(`${ADMIN}/${id}/${action}`, { method: "POST", body: JSON.stringify(body) }).then(() => undefined);

export const staffCounsellingApi = {
  async list(status: string): Promise<StaffBooking[]> {
    const res = await apiRequest<{ data: { bookings: StaffBooking[] | null } }>(status ? `${ADMIN}?status=${status}` : ADMIN);
    return res.data.bookings ?? [];
  },
  confirm: (id: number, meetingLink: string, venue: string) => act(id, "confirm", { meeting_link: meetingLink, venue }),
  decline: (id: number, reason: string) => act(id, "decline", { reason }),
  complete: (id: number, notes: string) => act(id, "complete", { notes }),
};
