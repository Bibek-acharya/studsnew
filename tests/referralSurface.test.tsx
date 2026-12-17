/**
 * The referral copy rules and the monthly cap. The page that renders them is
 * covered by `components/user/dashboard/invite/InvitePage.test.tsx`.
 */
import {
  CAP_REACHED,
  COPY,
  HOLD_RULE,
  capLine,
  monthlyCap,
} from "@/components/coins/referralView";
import type { ReferralStats } from "@/services/coinsApi";

const STATS: ReferralStats = {
  invited: 14,
  qualified: 9,
  pending: 3,
  expired: 1,
  rejected: 1,
  coins_earned_total: 540,
  this_month_qualified: 4,
  monthly_cap_remaining: 6,
  lifetime_cap_remaining: 60,
};

describe("the cap is reconstructed, not invented", () => {
  test("used plus remaining gives the total, and the meter follows it", () => {
    const cap = monthlyCap(STATS)!;
    expect(cap.used).toBe(4);
    expect(cap.remaining).toBe(6);
    expect(cap.cap).toBe(10);
    expect(cap.percent).toBe(40);
  });

  test("a cap of zero renders no meter rather than '0 of 0'", () => {
    // Both terms zero means a misconfigured economy, not a student at their
    // limit, and "0 of 0 used this month" is a claim about a limit that is not
    // there.
    expect(monthlyCap({ ...STATS, this_month_qualified: 0, monthly_cap_remaining: 0 })).toBeNull();
  });

  test("at the limit the copy says so, and promises no date", () => {
    const capped = monthlyCap({ ...STATS, this_month_qualified: 10, monthly_cap_remaining: 0 })!;
    expect(capped.remaining).toBe(0);
    expect(capped.percent).toBe(100);
    // No date: §2.4 sends none and 09 forbids promising one.
    expect(CAP_REACHED).toContain("It resets next month");
    expect(CAP_REACHED).not.toMatch(/\d{1,2} [A-Z][a-z]+ \d{4}|\d{4}-\d{2}-\d{2}/);
    expect(CAP_REACHED).not.toMatch(/\bon \d|January|February|March|April|May|June|July|August|September|October|November|December/);
  });

  test("the ordinary cap line states a cycle, not a date", () => {
    const line = capLine(4, 10);
    expect(line).toBe("4 of 10 used this month · resets next month");
    expect(line).not.toMatch(/\d{4}/);
  });
});

describe("the copy deck obeys 09 and 06 §10", () => {
  const banned = /prize|award|\bwin\b|winner|raffle|\bdraw\b|baksis|jitauri/i;
  const hasExclamation = /!/;
  // Word-bounded: an unanchored `Rs` matches the "rs" in "friends", which is how
  // a currency check ends up failing on a string that has no currency in it.
  const currency = /\bNPR\b|\bRs\.?\b|₹|\brupees?\b/i;
  const promisesABuy = /\bunlock|spend|buy|purchase|redeem|cash out/i;

  test("no banned windfall-gain word appears in any surface string", () => {
    // Naming, not phrasing: these are an Income Tax Act 2058 s.5/88A exposure.
    const strings = Object.values(COPY).map(String).concat([
      CAP_REACHED,
      HOLD_RULE,
      capLine(4, 10),
    ]);
    for (const text of strings) expect(text).not.toMatch(banned);
  });

  test("no exclamation mark in system copy", () => {
    for (const text of Object.values(COPY).map(String)) {
      expect(text).not.toMatch(hasExclamation);
    }
  });

  test("no currency is ever printed beside a coin count", () => {
    for (const text of Object.values(COPY).map(String)) {
      expect(text).not.toMatch(currency);
    }
  });

  test("the word 'free' never appears", () => {
    for (const text of Object.values(COPY).map(String)) {
      expect(text).not.toMatch(/\bfree\b/i);
    }
  });

  test("no share-side string implies coins can currently buy something", () => {
    // The earn side is live and the spend side is not. The referral surface is
    // where a student is told what coins are for, so nothing in the invite or the
    // share row may say they unlock anything.
    //
    // `spendNote` is excluded deliberately and is asserted separately: it is the
    // one honest statement about the gates, and its whole content is the denial.
    // Testing it against the same ban would fail on the word "spend" inside "not
    // spend them yet".
    const shareSide = Object.entries(COPY)
      .filter(([key]) => key !== "spendNote")
      .map(([, value]) => String(value));
    for (const text of shareSide) {
      expect(text).not.toMatch(promisesABuy);
    }

    // And the denial itself is present, and says the gates are off.
    expect(COPY.spendNote).toMatch(/not spend them yet/);
    expect(COPY.spendNote).toMatch(/when that switches on/);
    expect(COPY.spendNote).not.toMatch(/now you can (unlock|spend|buy)/i);
  });

  test("the share message is first person, because the student sends it", () => {
    expect(COPY.shareMessage).toContain("my code");
    expect(COPY.shareMessage).not.toMatch(hasExclamation);
    expect(COPY.shareMessage).not.toMatch(banned);
  });

  test("British-leaning spelling is used where a choice exists", () => {
    // `recognise`-style forms, not `-ize`. The strings here avoid the
    // contested spellings entirely, which is the stronger form of compliance.
    for (const text of Object.values(COPY).map(String)) {
      expect(text).not.toMatch(/\b(organize|organize[ds]?|customize|color|behavior|favorite|analyze)\w*/i);
    }
  });
});
