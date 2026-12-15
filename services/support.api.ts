import { apiRequest } from "./api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export type SupportStatus = "open" | "awaiting_student" | "resolved";

export interface SupportTicketSummary {
  id: number;
  code: string;
  topic: string;
  subject: string;
  status: SupportStatus;
  last_preview: string;
  last_message_at: string;
}

export interface SupportMessage {
  id: number;
  author_type: "student" | "staff";
  body: string;
  has_attachment: boolean;
  attachment_name?: string;
  created_at: string;
}

export type SupportTicketDetail = SupportTicketSummary & { messages: SupportMessage[] };

export const supportApi = {
  async list(status?: "open" | "resolved"): Promise<SupportTicketSummary[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const res = await apiRequest<{ data: SupportTicketSummary[] }>(`/api/v1/support/tickets${qs}`);
    return res.data;
  },
  async get(id: number): Promise<SupportTicketDetail> {
    const res = await apiRequest<{ data: SupportTicketDetail }>(`/api/v1/support/tickets/${id}`);
    return res.data;
  },
  async create(input: {
    topic: string;
    subject: string;
    message: string;
    attachment?: File;
  }): Promise<SupportTicketDetail> {
    const form = new FormData();
    form.append("topic", input.topic);
    form.append("subject", input.subject);
    form.append("message", input.message);
    if (input.attachment) form.append("attachment", input.attachment);
    const res = await apiRequest<{ data: SupportTicketDetail }>("/api/v1/support/tickets", {
      method: "POST",
      body: form,
    });
    return res.data;
  },
  async reply(id: number, body: string): Promise<SupportTicketDetail> {
    const res = await apiRequest<{ data: SupportTicketDetail }>(`/api/v1/support/tickets/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
    return res.data;
  },
  attachmentUrl(id: number, messageId: number): string {
    return `${API_BASE_URL}/api/v1/support/tickets/${id}/messages/${messageId}/attachment`;
  },
};
