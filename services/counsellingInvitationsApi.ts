import { apiRequest } from "./api";

export interface StudentInvitation {
  id: number;
  title: string;
  topic: string;
  college: string;
  institutionId: number;
  date: string;
  time: string;
  duration: number;
  mode: string;
  meetingLink: string;
  venue: string;
  description: string;
  prep: string;
  seats: number;
  seatsLeft: number;
  open: boolean;
  state: "pending" | "accepted" | "declined";
}

export interface CollegeInvitation {
  id: number;
  title: string;
  topic: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  seats: number;
  seatsLeft: number;
  open: boolean;
  status: string;
  responses: { name: string; state: string }[];
}

export interface InvitationInput {
  title: string;
  topic: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  meeting_link: string;
  venue: string;
  description: string;
  prep: string;
  seats: number;
  student_id: number | null;
}

// Wire objects are read field by field in the mappers below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const common = (i: Raw) => ({
  id: i.id,
  title: i.title ?? "",
  topic: i.topic ?? "",
  date: i.date ?? "",
  time: i.time ?? "",
  duration: i.duration ?? 0,
  mode: i.mode ?? "",
  seats: i.seats ?? 0,
  seatsLeft: i.seats_left ?? 0,
  open: Boolean(i.open),
});

const ME = "/api/v1/me/counselling/invitations";

export const studentInvitationsApi = {
  async list(): Promise<StudentInvitation[]> {
    const res = await apiRequest<{ data: { invitations: Raw[] | null } }>(ME);
    return (res.data.invitations ?? []).map((i) => ({
      ...common(i),
      college: i.college ?? "",
      institutionId: i.institution_id ?? 0,
      meetingLink: i.meeting_link ?? "",
      venue: i.venue ?? "",
      description: i.description ?? "",
      prep: i.prep ?? "",
      state: i.state === "accepted" || i.state === "declined" ? i.state : "pending",
    }));
  },
  async respond(id: number, action: "accept" | "decline" | "undo"): Promise<void> {
    await apiRequest(`${ME}/${id}/${action}`, { method: "POST" });
  },
};

const COLLEGE = "/api/v1/institution/counselling-invitations";

export const collegeInvitationsApi = {
  async list(): Promise<CollegeInvitation[]> {
    const res = await apiRequest<{ data: { invitations: Raw[] | null } }>(COLLEGE);
    return (res.data.invitations ?? []).map((i) => ({ ...common(i), status: i.status ?? "active", responses: i.responses ?? [] }));
  },
  async create(input: InvitationInput): Promise<void> {
    await apiRequest(COLLEGE, { method: "POST", body: JSON.stringify(input) });
  },
  async cancel(id: number): Promise<void> {
    await apiRequest(`${COLLEGE}/${id}/cancel`, { method: "POST" });
  },
  async eligibleStudents(): Promise<{ id: number; name: string }[]> {
    const res = await apiRequest<{ data: { students: { id: number; name: string }[] | null } }>(`${COLLEGE}/eligible-students`);
    return res.data.students ?? [];
  },
};
