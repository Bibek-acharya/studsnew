import { InviteError, type EmailInvite } from "@/services/invitesApi";
import type { SummaryReferral } from "@/services/coinsApi";
import { formatWhen } from "../help/supportHelpers";

export const MAX_ADDRESSES = 10;
export const NOTE_MAX = 200;

const EMAIL_RE = /^[^\s@,;]+@[^\s@,;.]+(\.[^\s@,;.]+)+$/;

/** Addresses as typed, split like the server splits them, de-duplicated ignoring case. */
export function parseAddresses(raw: string): string[] {
  const seen = new Map<string, string>();
  for (const piece of raw.split(/[\s,;]+/)) {
    const key = piece.toLowerCase();
    if (piece && !seen.has(key)) seen.set(key, piece);
  }
  return Array.from(seen.values());
}

/** `address` is kept apart from `message` so the caller can render it in a `<bdi>`. */
export type FormError = { message: string; address?: string };

export function formError(raw: string): FormError | null {
  const addresses = parseAddresses(raw);
  if (addresses.length === 0) return { message: "Enter at least one email address." };
  const bad = addresses.find((a) => !EMAIL_RE.test(a));
  if (bad) return { message: "Check this address:", address: bad };
  if (addresses.length > MAX_ADDRESSES) return { message: "You can invite up to 10 people at a time." };
  return null;
}

const GENERIC_ERROR = "Something went wrong. Please try again.";

const ERROR_MESSAGES = new Map<string, string>([
  ["daily_limit", "You’ve reached today’s invite limit. Try again tomorrow."],
  ["monthly_limit", "You’ve reached this month’s invite limit."],
  ["unavailable", "Email invites are unavailable right now. You can still share your link."],
  ["cooldown", "You can resend this invite 24 hours after the last one."],
  ["max_sends", "This invite has been sent the maximum number of times."],
  ["rate_limited", "Too many attempts. Please wait a while and try again."],
  ["no_addresses", "Enter at least one email address."],
  ["too_many", "You can invite up to 10 people at a time."],
  ["note_too_long", "The note can be at most 200 characters."],
  ["note_has_link", "Please remove links or web addresses from your note."],
  ["own_email", "You can’t invite your own email address."],
  ["not_found", "This invite is no longer pending."],
  ["not_pending", "This invite is no longer pending."],
  ["expired", "This invite has expired."],
]);

export function inviteErrorMessage(error: unknown): string {
  if (!(error instanceof InviteError)) return GENERIC_ERROR;
  return ERROR_MESSAGES.get(error.code) ?? GENERIC_ERROR;
}

export function tileCounts(
  invites: EmailInvite[] | null,
  referrals: SummaryReferral[],
): { sent: number | null; joined: number } {
  if (!invites) return { sent: null, joined: referrals.length };
  const matched = new Set(invites.map((i) => i.joinedReferralId));
  const unmatched = referrals.filter((r) => !matched.has(r.id)).length;
  return { sent: invites.length + unmatched, joined: referrals.length };
}

export function pendingInvites(invites: EmailInvite[]): EmailInvite[] {
  return invites.filter((i) => i.status === "pending" || i.status === "expired");
}

export type JoinedRow = { id: number; label: string; matched: boolean; referral: SummaryReferral };

/** One row per referral. The only identity ever shown is an address the student typed. */
export function joinedRows(invites: EmailInvite[] | null, referrals: SummaryReferral[]): JoinedRow[] {
  const emails = new Map<number, string>();
  for (const invite of invites ?? []) {
    if (invite.joinedReferralId !== null) emails.set(invite.joinedReferralId, invite.email);
  }
  return referrals.map((referral) => {
    const email = emails.get(referral.id);
    return { id: referral.id, label: email ?? "A friend joined", matched: !!email, referral };
  });
}

type Tone = "green" | "amber" | "gray";

export function stateLabel(state: string, awardedCoins: number): { label: string; tone: Tone } {
  switch (state) {
    case "settled":
      return { label: `Joined · +${awardedCoins} coins`, tone: "green" };
    case "settling":
    case "waiting_for_window":
      return { label: "Joined · reward on hold", tone: "amber" };
    case "waiting_for_invitee":
      return { label: "Joined · waiting for their first activity", tone: "amber" };
    case "expired":
    case "clawedback":
    case "rejected":
      return { label: "Joined · no reward", tone: "gray" };
    default:
      return { label: "Joined", tone: "gray" };
  }
}

function since(verb: string, iso: string, now: Date): string {
  const when = iso ? formatWhen(iso, now) : "";
  if (!when) return verb;
  return `${verb} ${when === "Just now" || when === "Yesterday" ? when.toLowerCase() : when}`;
}

export const invitedLabel = (iso: string, now: Date) => since("Invited", iso, now);
export const joinedLabel = (iso: string, now: Date) => since("Joined", iso, now);
