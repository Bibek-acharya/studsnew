/**
 * The referral copy and the monthly-cap helpers, in one place so the invite page
 * and its tests read the same strings.
 *
 * §2.4 sends one coin figure, `coins_earned_total`, and it is the settled one.
 * Nothing here prices a referral that is still on hold.
 */

import { fmtCoins } from "@/components/coins/useCoinState";
import type { ReferralStats } from "@/services/coinsApi";

/* ── Copy ──────────────────────────────────────────────────────────────────
 *
 * Every student-facing string for this surface, so that none of them is written
 * twice and the tests can assert against the same constants the page renders.
 *
 * Checked against `09-support-copy-cheat-sheet.md`: no "free", no currency
 * beside a coin count, no prize/award/win/raffle/draw, no exclamation marks,
 * British-leaning spelling, no second-person excitement, and no promised date.
 */

/**
 * 06 §10's deck says "60 StudsTokens for each friend who completes their first
 * action", and the 60 is dropped.
 *
 * `referral_referrer` is an economy config value (`03` §3.1) and §2.4 does not
 * return it, so writing 60 into this page is a copy that is wrong the day an
 * admin changes the award — the same rot `EarnRoutes` was built to prevent,
 * where a value copied out of configuration tells a student about an award that
 * has moved. The per-referral figure is not derived either: dividing
 * `coins_earned_total` by `qualified` is the client computing an economy number,
 * which is the one thing `services/coinsApi.ts` exists to refuse. So the promise
 * is made without a figure and every figure on the page is one the server sent.
 */
export const COPY = {
  title: "Invite a friend",
  subtitle: "Your code, and what has happened to each invite.",
  headline: "You get StudsTokens for each friend who completes their first action.",
  codeLabel: "Your referral code",
  copy: "Copy code",
  copied: "Copied",
  copiedToast: "Referral code copied.",
  shareHeading: "Share",
  shareWhatsApp: "WhatsApp",
  shareViber: "Viber",
  shareFacebook: "Facebook",
  shareEmail: "Email",
  copyLink: "Copy link",
  linkCopiedToast: "Referral link copied.",
  noInvites: "No invites yet.",
  /** §10's pre-filled message, which the STUDENT sends, so first person. */
  shareMessage: "I'm studying on StudSphere. Join me with my code {CODE}: {LINK}",
  spendNote:
    "Right now you can earn StudsTokens but not spend them yet. Everything you earn is kept, and it starts unlocking resources when that switches on.",
} as const;

/** §6's cap line, with the reset stated as a cycle rather than a date. */
export const capLine = (used: number, cap: number): string =>
  `${fmtCoins(used)} of ${fmtCoins(cap)} used this month · resets next month`;

/**
 * §10: "You've reached the monthly invite limit. It resets on {date}."
 *
 * Without the date, because §2.4 sends no reset date and this feature does not
 * promise one. "Next month" is a statement about the cycle the student is
 * already inside; a date would be a commitment nobody has made, and 09 is
 * explicit that support must never promise one.
 */
export const CAP_REACHED =
  "You've reached the monthly invite limit. It resets next month.";

/**
 * §6's honesty sentence, verbatim except that the amount is not in it.
 *
 * The original names "these 60 coins"; 60 is a config value this page does not
 * have (§ COPY.headline), and the sentence is about the RULE, not the figure —
 * "if they don't complete one, these StudsTokens are not released" says the
 * same thing and cannot go stale.
 */
export const HOLD_RULE =
  "We confirm their first completed action before releasing. If they don't complete one, these StudsTokens are not released.";

/**
 * The monthly cap, reconstructed from two facts the server sent.
 *
 * `03` §3.1 has `referral.monthly_cap` as config, and §2.4 sends
 * `monthly_cap_remaining` and `this_month_qualified` but not the cap itself.
 * The total is their sum, which is a reconstruction rather than an invention —
 * both terms are server-reported and the server keeps them consistent — and it
 * is the only arithmetic in this file. It exists because §6 wants a meter, and a
 * meter needs a denominator.
 *
 * A cap of zero (both terms zero, which means a misconfigured economy rather
 * than a student at their limit) returns null so the page renders no meter
 * instead of "0 of 0 used this month", which would be a claim about a limit
 * that does not exist.
 */
export function monthlyCap(
  stats: ReferralStats,
): { used: number; cap: number; remaining: number; percent: number } | null {
  const used = Math.max(0, Math.round(stats.this_month_qualified));
  const remaining = Math.max(0, Math.round(stats.monthly_cap_remaining));
  const cap = used + remaining;
  if (cap <= 0) return null;
  const percent = Math.max(0, Math.min(100, Math.round((used / cap) * 100)));
  return { used, cap, remaining, percent };
}
