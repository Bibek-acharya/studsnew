import { InviteError, type EmailInvite } from "@/services/invitesApi";
import type { SummaryReferral } from "@/services/coinsApi";
import {
  formError,
  inviteErrorMessage,
  invitedLabel,
  joinedRows,
  pendingInvites,
  stateLabel,
  tileCounts,
} from "./inviteHelpers";

const invite = (id: number, over: Partial<EmailInvite> = {}): EmailInvite => ({
  id,
  email: `f${id}@example.com`,
  status: "pending",
  createdAt: "2026-12-10T08:00:00Z",
  lastSentAt: null,
  canResend: true,
  joinedAt: null,
  joinedReferralId: null,
  ...over,
});

const referral = (id: number, state = "settled", awardedCoins = 0): SummaryReferral => ({
  id,
  state,
  referredAt: "2026-12-10T08:00:00Z",
  eligibleAt: null,
  awardedCoins,
});

describe("tileCounts", () => {
  it("counts a matched referral once and an unmatched one on top of the invites", () => {
    const invites = [invite(1, { status: "joined", joinedReferralId: 41 }), invite(2)];
    expect(tileCounts(invites, [referral(41), referral(42)])).toEqual({ sent: 3, joined: 2 });
  });

  it("has no sent figure until the invite list is known", () => {
    expect(tileCounts(null, [referral(41)])).toEqual({ sent: null, joined: 1 });
  });
});

describe("tab contents", () => {
  it("puts pending and expired invites under Pending", () => {
    const list = [invite(1), invite(2, { status: "expired" }), invite(3, { status: "joined" })];
    expect(pendingInvites(list).map((i) => i.id)).toEqual([1, 2]);
  });

  it("labels a joined row with the matched invite's email, else generically", () => {
    const invites = [invite(1, { status: "joined", joinedReferralId: 41 })];
    expect(joinedRows(invites, [referral(42), referral(41)]).map((r) => r.label)).toEqual([
      "A friend joined",
      "f1@example.com",
    ]);
    expect(joinedRows(null, [referral(41)])[0].label).toBe("A friend joined");
  });
});

describe("stateLabel", () => {
  it.each([
    ["settled", "Joined · +60 coins"],
    ["settling", "Joined · reward on hold"],
    ["waiting_for_window", "Joined · reward on hold"],
    ["waiting_for_invitee", "Joined · waiting for their first activity"],
    ["expired", "Joined · no reward"],
    ["clawedback", "Joined · no reward"],
    ["rejected", "Joined · no reward"],
    ["something_new", "Joined"],
    ["", "Joined"],
    ["constructor", "Joined"],
  ])("%s", (state, label) => {
    expect(stateLabel(state, 60).label).toBe(label);
  });
});

describe("formError", () => {
  const addresses = (n: number) => Array.from({ length: n }, (_, i) => `a${i}@example.com`).join(", ");

  it.each(["", "   ", " , ; "])("asks for an address for %j", (raw) => {
    expect(formError(raw)).toEqual({ message: "Enter at least one email address." });
  });

  it("names the first bad address separately from the message", () => {
    expect(formError("ok@example.com, nope, also-bad")).toEqual({
      message: "Check this address:",
      address: "nope",
    });
  });

  it("limits to 10 distinct addresses", () => {
    expect(formError(addresses(11))).toEqual({ message: "You can invite up to 10 people at a time." });
    expect(formError(addresses(10))).toBeNull();
    expect(formError(`${addresses(10)}; A0@Example.com`)).toBeNull();
  });
});

describe("inviteErrorMessage", () => {
  it.each([
    ["daily_limit", "You’ve reached today’s invite limit. Try again tomorrow."],
    ["monthly_limit", "You’ve reached this month’s invite limit."],
    ["unavailable", "Email invites are unavailable right now. You can still share your link."],
    ["cooldown", "You can resend this invite 24 hours after the last one."],
    ["max_sends", "This invite has been sent the maximum number of times."],
    ["rate_limited", "Too many attempts. Please wait a while and try again."],
    ["internal", "Something went wrong. Please try again."],
    ["brand_new_code", "Something went wrong. Please try again."],
    ["toString", "Something went wrong. Please try again."],
  ])("%s", (code, message) => {
    expect(inviteErrorMessage(new InviteError("server text", code))).toBe(message);
  });

  it("is generic for a non-InviteError", () => {
    expect(inviteErrorMessage(new Error("boom"))).toBe("Something went wrong. Please try again.");
  });
});

describe("invitedLabel", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it.each([
    ["2026-12-17T11:59:50Z", "Invited just now"],
    ["2026-12-17T11:55:00Z", "Invited 5 min ago"],
    ["", "Invited"],
  ])("%s", (iso, label) => {
    expect(invitedLabel(iso, now)).toBe(label);
  });
});
