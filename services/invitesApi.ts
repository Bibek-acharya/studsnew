/**
 * Client for a student's email invites and the public invite opt-out.
 *
 * Every failure is thrown as an `InviteError`, whose `code` is what callers
 * branch on.
 */
import { apiRequest } from "./api";

export type EmailInvite = {
  id: number;
  email: string;
  status: "pending" | "joined" | "expired";
  createdAt: string;
  lastSentAt: string | null;
  canResend: boolean;
  joinedAt: string | null;
  joinedReferralId: number | null;
};

export type SendResult = {
  sent: number;
  skipped: number;
  failed: number;
  alreadyInvited: string[];
  invalid: string[];
};

export class InviteError extends Error {
  code: string;
  /** Seconds. Absent when the response body did not say. */
  retryAfter?: number;

  constructor(message: string, code: string, retryAfter?: number) {
    super(message);
    this.name = "InviteError";
    this.code = code;
    if (retryAfter !== undefined) this.retryAfter = retryAfter;
  }
}

type WireInvite = {
  id: number;
  email: string;
  status: EmailInvite["status"];
  created_at: string;
  last_sent_at?: string | null;
  can_resend: boolean;
  joined_at?: string | null;
  joined_referral_id?: number | null;
};

type WireSendResult = {
  sent: number;
  skipped: number;
  failed: number;
  already_invited: string[] | null;
  invalid: string[] | null;
};

const BASE = "/api/v1/referrals/invites";

function toInvite(row: WireInvite): EmailInvite {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    createdAt: row.created_at,
    lastSentAt: row.last_sent_at ?? null,
    canResend: row.can_resend,
    joinedAt: row.joined_at ?? null,
    joinedReferralId: row.joined_referral_id ?? null,
  };
}

function toInviteError(error: unknown): InviteError {
  const { status, payload, message } = (error ?? {}) as {
    status?: number;
    payload?: { code?: unknown; retry_after?: unknown } | null;
    message?: string;
  };
  if (typeof status !== "number") {
    return new InviteError("Something went wrong, please try again", "unknown");
  }
  // The per-IP limiter is shared middleware: its 429 has no code, and its wait
  // is only in the Retry-After header, which apiRequest does not expose.
  const code =
    typeof payload?.code === "string" && payload.code
      ? payload.code
      : status === 429
        ? "rate_limited"
        : "unknown";
  const retryAfter =
    typeof payload?.retry_after === "number" ? payload.retry_after : undefined;
  return new InviteError(message || "Request failed", code, retryAfter);
}

async function request<T>(
  ...args: Parameters<typeof apiRequest>
): Promise<T> {
  try {
    return await apiRequest<T>(...args);
  } catch (error) {
    throw toInviteError(error);
  }
}

export const invitesApi = {
  async list(): Promise<EmailInvite[]> {
    const res = await request<{ data: WireInvite[] | null }>(BASE);
    return (res.data ?? []).map(toInvite);
  },

  async send(emails: string[], note: string): Promise<SendResult> {
    const { data } = await request<{ data: WireSendResult }>(BASE, {
      method: "POST",
      body: JSON.stringify({ emails, note }),
    });
    return {
      sent: data.sent,
      skipped: data.skipped,
      failed: data.failed,
      alreadyInvited: data.already_invited ?? [],
      invalid: data.invalid ?? [],
    };
  },

  async resend(id: number): Promise<EmailInvite> {
    const { data } = await request<{ data: WireInvite }>(`${BASE}/${id}/resend`, {
      method: "POST",
    });
    return toInvite(data);
  },

  async cancel(id: number): Promise<void> {
    await request(`${BASE}/${id}`, { method: "DELETE" });
  },

  /** Public: the signed token is the only credential. */
  async optOut(token: string): Promise<void> {
    await request("/api/v1/invites/opt-out", {
      method: "POST",
      body: JSON.stringify({ token }),
      // Overrides the stored bearer token apiRequest would otherwise attach.
      headers: { Authorization: "" },
      suppressAuthExpired: true,
    });
  },
};
