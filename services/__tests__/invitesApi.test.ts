import { apiRequest } from "@/services/api";
import { InviteError, invitesApi } from "@/services/invitesApi";

jest.mock("@/services/api", () => ({
  apiRequest: jest.fn(),
}));

const mockedApiRequest = apiRequest as unknown as jest.Mock;

const httpError = (status: number, payload: Record<string, unknown>) =>
  Object.assign(new Error(String(payload.error)), { status, payload });

const failure = async (promise: Promise<unknown>): Promise<InviteError> => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(InviteError);
  return error as InviteError;
};

const wire = {
  id: 7,
  email: "friend@example.com",
  status: "joined",
  created_at: "2026-12-10T08:00:00Z",
  last_sent_at: "2026-12-11T08:00:00Z",
  can_resend: false,
  joined_at: "2026-12-12T08:00:00Z",
  joined_referral_id: 42,
};

const invite = {
  id: 7,
  email: "friend@example.com",
  status: "joined",
  createdAt: "2026-12-10T08:00:00Z",
  lastSentAt: "2026-12-11T08:00:00Z",
  canResend: false,
  joinedAt: "2026-12-12T08:00:00Z",
  joinedReferralId: 42,
};

beforeEach(() => mockedApiRequest.mockReset());

describe("invitesApi requests", () => {
  test("list reads the sender's invites in camel case", async () => {
    mockedApiRequest.mockResolvedValue({ data: [wire] });
    expect(await invitesApi.list()).toEqual([invite]);
    expect(mockedApiRequest).toHaveBeenCalledWith("/api/v1/referrals/invites");
  });

  test("list maps absent nullable fields to null", async () => {
    mockedApiRequest.mockResolvedValue({
      data: [{ ...wire, status: "pending", last_sent_at: null, joined_at: null, joined_referral_id: null }],
    });
    expect(await invitesApi.list()).toEqual([
      { ...invite, status: "pending", lastSentAt: null, joinedAt: null, joinedReferralId: null },
    ]);
  });

  test("list reads a null collection as empty", async () => {
    mockedApiRequest.mockResolvedValue({ data: null });
    expect(await invitesApi.list()).toEqual([]);
  });

  test("send posts emails and note", async () => {
    mockedApiRequest.mockResolvedValue({
      data: { sent: 2, skipped: 1, failed: 0, already_invited: ["a@b.co"], invalid: ["nope"] },
    });
    expect(await invitesApi.send(["a@b.co", "nope"], "join me")).toEqual({
      sent: 2,
      skipped: 1,
      failed: 0,
      alreadyInvited: ["a@b.co"],
      invalid: ["nope"],
    });
    expect(mockedApiRequest).toHaveBeenCalledWith("/api/v1/referrals/invites", {
      method: "POST",
      body: JSON.stringify({ emails: ["a@b.co", "nope"], note: "join me" }),
    });
  });

  test("send reads null address lists as empty", async () => {
    mockedApiRequest.mockResolvedValue({
      data: { sent: 1, skipped: 0, failed: 0, already_invited: null, invalid: null },
    });
    expect(await invitesApi.send(["a@b.co"], "")).toMatchObject({ alreadyInvited: [], invalid: [] });
  });

  test("resend posts to the invite and returns the updated row", async () => {
    mockedApiRequest.mockResolvedValue({ data: wire });
    expect(await invitesApi.resend(7)).toEqual(invite);
    expect(mockedApiRequest).toHaveBeenCalledWith("/api/v1/referrals/invites/7/resend", {
      method: "POST",
    });
  });

  test("cancel deletes the invite", async () => {
    mockedApiRequest.mockResolvedValue({ message: "cancelled" });
    await expect(invitesApi.cancel(7)).resolves.toBeUndefined();
    expect(mockedApiRequest).toHaveBeenCalledWith("/api/v1/referrals/invites/7", {
      method: "DELETE",
    });
  });

  test("optOut posts the token without a bearer token or session expiry", async () => {
    mockedApiRequest.mockResolvedValue({ message: "unsubscribed" });
    await expect(invitesApi.optOut("signed")).resolves.toBeUndefined();
    expect(mockedApiRequest).toHaveBeenCalledWith("/api/v1/invites/opt-out", {
      method: "POST",
      body: JSON.stringify({ token: "signed" }),
      headers: { Authorization: "" },
      suppressAuthExpired: true,
    });
  });
});

describe("invitesApi failures", () => {
  test("a quota 429 carries code and retryAfter", async () => {
    mockedApiRequest.mockRejectedValue(
      httpError(429, { error: "You have reached today's invite limit", code: "daily_limit", retry_after: 3600 }),
    );
    const error = await failure(invitesApi.send(["a@b.co"], ""));
    expect(error.code).toBe("daily_limit");
    expect(error.retryAfter).toBe(3600);
    expect(error.message).toBe("You have reached today's invite limit");
  });

  test("the shared limiter's 429 has no code and becomes rate_limited", async () => {
    mockedApiRequest.mockRejectedValue(
      httpError(429, { success: false, error: "Too many requests" }),
    );
    const error = await failure(invitesApi.resend(7));
    expect(error.code).toBe("rate_limited");
    expect(error.retryAfter).toBeUndefined();
    expect(error.message).toBe("Too many requests");
  });

  test.each([
    ["list", () => invitesApi.list(), 403, "forbidden"],
    ["cancel", () => invitesApi.cancel(7), 404, "not_found"],
    ["optOut", () => invitesApi.optOut("bad"), 400, "invalid_token"],
  ])("%s passes the server's code through", async (_name, call, status, code) => {
    mockedApiRequest.mockRejectedValue(httpError(status, { error: "refused", code }));
    expect((await failure(call())).code).toBe(code);
  });

  test("a failure with no HTTP response is unknown and hides the raw text", async () => {
    mockedApiRequest.mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await failure(invitesApi.list());
    expect(error.code).toBe("unknown");
    expect(error.message).toBe("Something went wrong, please try again");
  });
});
