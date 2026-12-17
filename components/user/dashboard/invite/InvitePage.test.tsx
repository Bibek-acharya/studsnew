/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
jest.mock("@/services/coinsApi", () => ({
  coinsApi: { getReferralSummary: jest.fn() },
}));
jest.mock("@/services/api", () => ({ apiRequest: jest.fn() }));

import InvitePage from "./InvitePage";
import { coinsApi, type ReferralSummary } from "@/services/coinsApi";
import { invitesApi, InviteError, type EmailInvite, type SendResult } from "@/services/invitesApi";
import { CAP_REACHED, COPY, HOLD_RULE, capLine } from "@/components/coins/referralView";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const summaryMock = coinsApi.getReferralSummary as jest.Mock;
let list: jest.SpyInstance;
let send: jest.SpyInstance;
let resend: jest.SpyInstance;
let cancel: jest.SpyInstance;

const LINK = "https://studsphere.com/r/7K2M9Q4XTB?a=1&b=2";

const summary = (over: Partial<ReferralSummary> = {}): ReferralSummary => ({
  referral_code: "7K2M9Q4XTB",
  referral_link: LINK,
  stats: {
    invited: 2,
    qualified: 1,
    pending: 1,
    expired: 0,
    rejected: 0,
    coins_earned_total: 540,
    this_month_qualified: 4,
    monthly_cap_remaining: 6,
    lifetime_cap_remaining: 60,
  },
  holdDays: 7,
  qualificationNotice: "",
  referrals: [
    { id: 41, state: "settled", referredAt: "2026-12-01T08:00:00Z", eligibleAt: null, awardedCoins: 60 },
    { id: 42, state: "waiting_for_invitee", referredAt: "2026-12-02T08:00:00Z", eligibleAt: null, awardedCoins: 0 },
  ],
  ...over,
});

const invite = (id: number, over: Partial<EmailInvite> = {}): EmailInvite => ({
  id,
  email: `f${id}@example.com`,
  status: "pending",
  createdAt: new Date().toISOString(),
  lastSentAt: null,
  canResend: true,
  joinedAt: null,
  joinedReferralId: null,
  ...over,
});

const result = (over: Partial<SendResult> = {}): SendResult => ({
  sent: 1,
  skipped: 0,
  failed: 0,
  alreadyInvited: [],
  invalid: [],
  ...over,
});

let root: Root | null = null;
let container: HTMLElement | null = null;

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function render() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(<InvitePage />);
  });
  await flush();
}

const text = () => document.body.textContent ?? "";

function find(label: string | RegExp, selector = "button"): HTMLElement | undefined {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find((n) =>
    typeof label === "string" ? n.textContent?.trim() === label : label.test(n.textContent ?? ""),
  );
}

function byText(label: string | RegExp, selector = "button"): HTMLElement {
  const el = find(label, selector);
  if (!el) throw new Error(`No ${selector} with text ${label}`);
  return el;
}

async function click(el: HTMLElement) {
  await act(async () => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await flush();
}

async function type(selector: string, value: string) {
  const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
  await act(async () => {
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const emails = () => document.querySelector<HTMLInputElement>("#invite-emails")!;
const note = () => document.querySelector<HTMLTextAreaElement>("#invite-note")!;
const sendButton = () => byText(/Send invites|Sending/) as HTMLButtonElement;
const tile = (label: string) =>
  byText(label, "dt").parentElement!.querySelector("dd")!.textContent;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  summaryMock.mockReset();
  summaryMock.mockResolvedValue(summary());
  list = jest.spyOn(invitesApi, "list").mockResolvedValue([
    invite(1, { status: "joined", joinedReferralId: 41 }),
    invite(2),
    invite(3, { status: "expired", canResend: false }),
    invite(4, { canResend: false }),
  ]);
  send = jest.spyOn(invitesApi, "send").mockResolvedValue(result());
  resend = jest.spyOn(invitesApi, "resend").mockResolvedValue(invite(2, { canResend: false }));
  cancel = jest.spyOn(invitesApi, "cancel").mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  document.body.innerHTML = "";
  jest.restoreAllMocks();
});

describe("page states", () => {
  it("shows a skeleton until the summary arrives", async () => {
    summaryMock.mockReturnValue(new Promise(() => {}));
    await render();
    expect(document.querySelector('[data-testid="referral-skeleton"]')).not.toBeNull();
  });

  it("a summary failure is a full-page retry", async () => {
    summaryMock.mockResolvedValueOnce(null);
    await render();
    expect(text()).toContain("We couldn’t load your invite details.");
    expect(text()).not.toContain("Share your link");
    await click(byText("Try again"));
    expect(text()).toContain("Share your link");
  });

  it("a list failure shows a retry while the share link stays", async () => {
    list.mockRejectedValueOnce(new InviteError("x", "unknown"));
    await render();
    expect(text()).toContain("We couldn’t load your invites.");
    expect(document.querySelector<HTMLInputElement>("#invite-link")!.value).toBe(LINK);
    expect(tile("Invites sent")).toBe("–");
    await click(byText("Try again"));
    expect(text()).toContain("f2@example.com");
  });
});

describe("hero", () => {
  it("states the rule and the server's figures", async () => {
    await render();
    expect(text()).toContain("Invite friends, earn coins");
    expect(text()).toContain(HOLD_RULE);
    expect(text()).toContain(capLine(4, 10));
    expect(text()).not.toMatch(/25 coins/);
    // 4 listed invites + referral 42, which no invite matched.
    expect(tile("Invites sent")).toBe("5");
    expect(tile("Friends joined")).toBe("2");
    expect(tile("Coins earned")).toBe("540");
  });

  it("shows the qualification notice and the reached cap", async () => {
    const base = summary();
    summaryMock.mockResolvedValue(
      summary({
        qualificationNotice: "Referral StudsTokens cannot be added yet.",
        stats: { ...base.stats, this_month_qualified: 10, monthly_cap_remaining: 0 },
      }),
    );
    await render();
    expect(text()).toContain("Referral StudsTokens cannot be added yet.");
    expect(text()).toContain(CAP_REACHED);
  });
});

describe("share card", () => {
  it("builds every share target from referral_link", async () => {
    await render();
    const message = encodeURIComponent(
      COPY.shareMessage.replace("{CODE}", "7K2M9Q4XTB").replace("{LINK}", LINK),
    );
    const href = (label: string) => byText(label, "a").getAttribute("href");
    expect(document.querySelector<HTMLInputElement>("#invite-link")!.value).toBe(LINK);
    expect(href("WhatsApp")).toBe(`https://wa.me/?text=${message}`);
    expect(href("Viber")).toBe(`viber://chat?text=${message}`);
    expect(href("Facebook")).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(LINK)}`,
    );
    expect(href("Email")).toBe(
      `mailto:?subject=${encodeURIComponent("Join me on StudSphere")}&body=${message}`,
    );
  });

  it("copies the link and announces it", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await render();
    await click(byText("Copy"));
    expect(writeText).toHaveBeenCalledWith(LINK);
    expect(document.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(text()).toContain("Invite link copied");
  });

  it("says so when copying fails", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    document.execCommand = jest.fn().mockReturnValue(false);
    await render();
    await click(byText("Copy"));
    expect(text()).toContain("Copying didn’t work");
    expect(text()).not.toContain("Invite link copied");
  });

  it("is disabled with an explanation, as is the form, when there is no link", async () => {
    summaryMock.mockResolvedValue(summary({ referral_code: "", referral_link: "" }));
    await render();
    expect(text()).toContain("Your invite link isn’t ready yet.");
    expect(find("WhatsApp", "a")).toBeUndefined();
    expect((byText("WhatsApp") as HTMLButtonElement).disabled).toBe(true);
    expect((byText("Copy") as HTMLButtonElement).disabled).toBe(true);
    expect(emails().disabled).toBe(true);
    expect(note().disabled).toBe(true);
    expect(sendButton().disabled).toBe(true);
  });
});

describe("email form", () => {
  it.each([
    ["", "Enter at least one email address."],
    ["a@example.com, nope", "Check this address: nope"],
    [Array.from({ length: 11 }, (_, i) => `p${i}@example.com`).join(","), "You can invite up to 10 people at a time."],
  ])("blocks %j client-side with no request", async (value, message) => {
    await render();
    await type("#invite-emails", value);
    await click(sendButton());
    expect(document.querySelector('[role="alert"]')!.textContent).toBe(message);
    expect(send).not.toHaveBeenCalled();
  });

  it("isolates an echoed bad address", async () => {
    await render();
    await type("#invite-emails", "‮evil");
    await click(sendButton());
    expect(document.querySelector('[role="alert"] bdi')!.textContent).toBe("‮evil");
  });

  it("sends the addresses and note, clears the form and refreshes the list", async () => {
    send.mockResolvedValue(result({ sent: 2 }));
    await render();
    expect(list).toHaveBeenCalledTimes(1);
    await type("#invite-emails", "a@example.com; b@example.com");
    await type("#invite-note", "join me");
    list.mockResolvedValue([invite(9, { email: "a@example.com" })]);
    await click(sendButton());
    expect(send).toHaveBeenCalledWith(["a@example.com", "b@example.com"], "join me");
    expect(emails().value).toBe("");
    expect(note().value).toBe("");
    expect(text()).toContain("2 invites sent");
    expect(list).toHaveBeenCalledTimes(2);
    expect(byText(/Pending \(1\)/)).toBeTruthy();
  });

  it("shows already-invited and invalid addresses from a partial result", async () => {
    send.mockResolvedValue(
      result({ sent: 1, alreadyInvited: ["b@example.com"], invalid: ["‮c@example.com"] }),
    );
    await render();
    await type("#invite-emails", "a@example.com, b@example.com, c@example.com");
    await click(sendButton());
    expect(text()).toContain("1 invite sent");
    expect(text()).toContain("Already invited:");
    const isolated = Array.from(document.querySelectorAll("bdi")).map((n) => n.textContent);
    expect(isolated).toEqual(expect.arrayContaining(["b@example.com", "‮c@example.com"]));
  });

  it("reports skipped and failed counts, keeping the input when some failed", async () => {
    send.mockResolvedValue(result({ sent: 1, skipped: 1, failed: 2 }));
    await render();
    await type("#invite-emails", "a@example.com");
    await click(sendButton());
    expect(text()).toContain("2 couldn’t be sent. Please try again.");
    expect(text()).toContain("1 was skipped.");
    expect(text()).not.toMatch(/opted out|unsubscribed/i);
    expect(emails().value).toBe("a@example.com");
  });

  it.each([
    result({ sent: 0, skipped: 1 }),
    result({ sent: 0, failed: 1 }),
    result({ sent: 0, alreadyInvited: ["a@example.com"] }),
  ])("never says sent when nothing was (%j)", async (res) => {
    send.mockResolvedValue(res);
    await render();
    await type("#invite-emails", "a@example.com");
    await click(sendButton());
    expect(text()).toContain("No new invites went out.");
    expect(text()).not.toMatch(/\d+ invites? sent|Invite sent/);
    expect(emails().value).toBe("a@example.com");
  });

  it.each([
    ["daily_limit", "You’ve reached today’s invite limit. Try again tomorrow."],
    ["monthly_limit", "You’ve reached this month’s invite limit."],
    ["unavailable", "Email invites are unavailable right now. You can still share your link."],
    ["note_has_link", "Please remove links or web addresses from your note."],
    ["rate_limited", "Too many attempts. Please wait a while and try again."],
    ["weird", "Something went wrong. Please try again."],
  ])("maps a %s failure and keeps the input", async (code, message) => {
    send.mockRejectedValue(new InviteError("raw server text", code));
    await render();
    await type("#invite-emails", "a@example.com");
    await click(sendButton());
    expect(document.querySelector('[role="alert"]')!.textContent).toBe(message);
    expect(text()).not.toContain("raw server text");
    expect(emails().value).toBe("a@example.com");
    expect(sendButton().disabled).toBe(false);
  });

  it("a double click sends once", async () => {
    const pending = deferred<SendResult>();
    send.mockReturnValue(pending.promise);
    await render();
    await type("#invite-emails", "a@example.com");
    const button = sendButton();
    await act(async () => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(send).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve(result()));
    await flush();
  });
});

describe("invites list", () => {
  it("shows pending and expired rows, with no actions on the expired one", async () => {
    await render();
    expect(byText("Pending (3)")).toBeTruthy();
    expect(byText("Joined (2)")).toBeTruthy();
    const expired = byText(/f3@example.com/, "li");
    expect(expired.textContent).toContain("Expired");
    expect(expired.querySelectorAll("button")).toHaveLength(0);
  });

  it("shows one joined row per referral, labelled by the matched email when there is one", async () => {
    await render();
    await click(byText("Joined (2)"));
    const rows = Array.from(document.querySelectorAll("li")).map((li) => li.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("f1@example.com");
    expect(rows[0]).toContain("Joined · +60 coins");
    expect(rows[1]).toContain("A friend joined");
    expect(rows[1]).toContain("Joined · waiting for their first activity");
  });

  it("empty states", async () => {
    list.mockResolvedValue([]);
    summaryMock.mockResolvedValue(summary({ referrals: [] }));
    await render();
    expect(text()).toContain("No pending invites");
    await click(byText("Joined (0)"));
    expect(text()).toContain("No friends have joined yet");
  });

  it("disables Resend unless canResend", async () => {
    await render();
    const row = byText(/f4@example.com/, "li");
    const button = Array.from(row.querySelectorAll("button")).find((b) => b.textContent === "Resend")!;
    expect(button.disabled).toBe(true);
    expect(button.title).not.toBe("");
    await click(button);
    expect(resend).not.toHaveBeenCalled();
  });

  it("resends once on a double click and takes the updated row", async () => {
    const pending = deferred<EmailInvite>();
    resend.mockReturnValue(pending.promise);
    await render();
    const row = byText(/f2@example.com/, "li");
    const button = Array.from(row.querySelectorAll("button")).find((b) => b.textContent === "Resend")!;
    await act(async () => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(resend).toHaveBeenCalledTimes(1);
    expect(resend).toHaveBeenCalledWith(2);
    list.mockReturnValue(new Promise(() => {}));
    await act(async () => pending.resolve(invite(2, { canResend: false })));
    await flush();
    expect(text()).toContain("Invite sent again");
    expect(
      Array.from(byText(/f2@example.com/, "li").querySelectorAll("button")).find(
        (b) => b.textContent === "Resend",
      )!.disabled,
    ).toBe(true);
  });

  it.each([
    ["cooldown", "You can resend this invite 24 hours after the last one."],
    ["max_sends", "This invite has been sent the maximum number of times."],
    ["rate_limited", "Too many attempts. Please wait a while and try again."],
  ])("a %s resend failure is explained", async (code, message) => {
    resend.mockRejectedValue(new InviteError("raw", code));
    await render();
    const row = byText(/f2@example.com/, "li");
    await click(Array.from(row.querySelectorAll("button")).find((b) => b.textContent === "Resend")!);
    expect(text()).toContain(message);
    expect(text()).not.toContain("Invite sent again");
  });

  it("cancels only after confirmation", async () => {
    await render();
    const open = () =>
      click(
        Array.from(byText(/f2@example.com/, "li").querySelectorAll("button")).find(
          (b) => b.textContent === "Cancel",
        )!,
      );
    await open();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(cancel).not.toHaveBeenCalled();
    await click(byText("Keep invite"));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(cancel).not.toHaveBeenCalled();

    await open();
    list.mockReturnValue(new Promise(() => {}));
    await click(byText("Cancel invite"));
    expect(cancel).toHaveBeenCalledWith(2);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(find(/f2@example.com/, "li")).toBeUndefined();
    expect(text()).toContain("Invite cancelled");
  });

  it("a double-clicked confirmation cancels once, and a failure keeps the row", async () => {
    const pending = deferred<void>();
    cancel.mockReturnValue(pending.promise);
    await render();
    await click(
      Array.from(byText(/f2@example.com/, "li").querySelectorAll("button")).find(
        (b) => b.textContent === "Cancel",
      )!,
    );
    const confirm = byText("Cancel invite");
    await act(async () => {
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(cancel).toHaveBeenCalledTimes(1);
    await act(async () => pending.reject(new InviteError("raw", "internal")));
    await flush();
    expect(text()).toContain("Something went wrong. Please try again.");
    expect(find(/f2@example.com/, "li")).toBeTruthy();
  });

  it("keeps the rows on screen when a background refresh fails", async () => {
    await render();
    list.mockRejectedValue(new InviteError("x", "unknown"));
    await type("#invite-emails", "a@example.com");
    await click(sendButton());
    expect(text()).toContain("f2@example.com");
    expect(text()).not.toContain("We couldn’t load your invites.");
  });
});
