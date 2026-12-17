import { apiRequest } from "./api";

export type ApplicationKind = "college" | "scholarship";

export interface StudentApplication {
  id: number;
  kind: ApplicationKind;
  title: string;
  organisation: string;
  subtitle: string;
  appliedAt: string;
  reference: string;
  status: string;
  stage: number;
  statement: string;
  documents: { label: string; url: string }[];
  institutionId: number | null;
  canWithdraw: boolean;
  paid: boolean;
}

// Wire objects are read field by field in the mapper below.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const toApplication = (a: Raw): StudentApplication => ({
  id: a.id,
  kind: a.kind === "scholarship" ? "scholarship" : "college",
  title: a.title ?? "",
  organisation: a.organisation ?? "",
  subtitle: a.subtitle ?? "",
  appliedAt: a.applied_at ?? "",
  reference: a.reference ?? "",
  status: a.status ?? "",
  stage: a.stage ?? 0,
  statement: a.statement ?? "",
  documents: a.documents ?? [],
  institutionId: a.institution_id ?? null,
  canWithdraw: Boolean(a.can_withdraw),
  paid: Boolean(a.paid),
});

export const myApplicationsApi = {
  async list(): Promise<StudentApplication[]> {
    const res = await apiRequest<{ data: { applications: Raw[] | null } }>("/api/v1/me/applications");
    return (res.data.applications ?? []).map(toApplication);
  },
  async withdraw(kind: ApplicationKind, id: number): Promise<void> {
    await apiRequest(`/api/v1/me/applications/${kind}/${id}/withdraw`, { method: "POST" });
  },
  async messageCollege(institutionId: number, content: string, clientMessageId: string): Promise<void> {
    await apiRequest("/api/v1/conversations", {
      method: "POST",
      body: JSON.stringify({ institution_id: institutionId, content, client_message_id: clientMessageId }),
    });
  },
};
