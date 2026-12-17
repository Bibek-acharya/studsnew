/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import ApplicationsPage from "./ApplicationsPage";
import { myApplicationsApi, type StudentApplication } from "@/services/myApplicationsApi";

jest.mock("@/services/myApplicationsApi", () => ({
  myApplicationsApi: { list: jest.fn(), withdraw: jest.fn(), messageCollege: jest.fn() },
}));
const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = myApplicationsApi as unknown as Record<string, jest.Mock>;

const app = (over: Partial<StudentApplication>): StudentApplication => ({
  id: 1, kind: "college", title: "BSc CSIT", organisation: "Himalayan College", subtitle: "Bachelor",
  appliedAt: "2026-12-10T10:00:00Z", reference: "APP-1", status: "under_review", stage: 1,
  statement: "I like code", documents: [{ label: "Transcript", url: "/uploads/t.pdf" }],
  institutionId: 55, canWithdraw: true, paid: false, ...over,
});
const data = [
  app({}),
  app({ id: 2, title: "BBA", organisation: "Everest School", status: "approved", stage: 3, canWithdraw: false, institutionId: null, reference: "APP-2" }),
  app({ id: 9, kind: "scholarship", title: "Merit Grant", organisation: "StudSphere Trust", status: "pending", stage: 0, paid: true, institutionId: null, reference: "PS-00012" }),
];

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const buttons = (label: string) =>
  Array.from(document.querySelectorAll("button")).filter((b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);
const click = async (label: string) => {
  const all = buttons(label);
  if (!all.length) throw new Error(`no button "${label}"`);
  await act(async () => { all[all.length - 1].click(); });
  await flush();
};
const type = (selector: string, value: string) => {
  const el = document.querySelector(selector) as HTMLTextAreaElement | HTMLSelectElement;
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLTextAreaElement;
  act(() => {
    Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
};
const render = async () => {
  await act(async () => { root.render(<ApplicationsPage />); });
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  api.list.mockResolvedValue(data);
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
});

describe("ApplicationsPage", () => {
  it("shows stats and counts both kinds in the tabs", async () => {
    await render();
    expect(text()).toContain("3Total");
    expect(text()).toContain("2In progress");
    expect(text()).toContain("1Accepted");
    expect(text()).toContain("College applications (2)");
    expect(text()).toContain("Scholarship applications (1)");
  });

  it("shows college applications first and scholarships on their tab", async () => {
    await render();
    expect(text()).toContain("BSc CSIT");
    expect(text()).not.toContain("Merit Grant");
    await click("Scholarship applications (1)");
    expect(text()).toContain("Merit Grant");
    expect(text()).not.toContain("BSc CSIT");
  });

  it("filters by status", async () => {
    await render();
    type('select[aria-label="Filter by status"]', "Accepted");
    expect(text()).toContain("BBA");
    expect(text()).not.toContain("BSc CSIT");
    type('select[aria-label="Filter by status"]', "Rejected");
    expect(text()).toContain("No applications with this status");
  });

  it("marks the current step of the progress", async () => {
    await render();
    const current = document.querySelector('article [aria-current="step"]');
    expect(current?.textContent).toContain("Under review");
  });

  it("shows the statement and documents only when expanded", async () => {
    await render();
    expect(text()).not.toContain("I like code");
    await act(async () => { buttons("Details")[0].click(); });
    expect(text()).toContain("I like code");
    expect(document.querySelector('a[href$="/uploads/t.pdf"]')?.textContent).toContain("Transcript");
  });

  it("offers Message college only when the college has an account", async () => {
    await render();
    expect(buttons("Message college")).toHaveLength(1);
  });

  it("sends a message to the college and opens the chat", async () => {
    api.messageCollege.mockResolvedValue(undefined);
    await render();
    await click("Message college");
    type("#message-college-text", "When is the interview?");
    await click("Send message");
    expect(api.messageCollege).toHaveBeenCalledWith(55, "When is the interview?", expect.any(String));
    expect(push).toHaveBeenCalledWith("/user/dashboard/chat");
  });

  it("keeps the message when sending fails", async () => {
    api.messageCollege.mockRejectedValue(new Error("offline"));
    await render();
    await click("Message college");
    type("#message-college-text", "When is the interview?");
    await click("Send message");
    expect((document.querySelector("#message-college-text") as HTMLTextAreaElement).value).toBe("When is the interview?");
    expect(text()).toContain("offline");
  });

  it("withdraws only after confirmation, then reloads", async () => {
    api.withdraw.mockResolvedValue(undefined);
    await render();
    expect(buttons("Withdraw")).toHaveLength(1);
    await click("Withdraw");
    expect(api.withdraw).not.toHaveBeenCalled();
    expect(text()).not.toContain("won’t be refunded");
    await click("Withdraw application");
    expect(api.withdraw).toHaveBeenCalledWith("college", 1);
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("warns about the fee before withdrawing a paid application", async () => {
    await render();
    await click("Scholarship applications (1)");
    await click("Withdraw");
    expect(text()).toContain("won’t be refunded automatically");
  });

  it("links the empty state to the right place for each tab", async () => {
    api.list.mockResolvedValue([]);
    await render();
    expect(text()).toContain("You haven’t applied to any college yet");
    expect(document.querySelector('a[href="/find-college"]')).not.toBeNull();
    await click("Scholarship applications (0)");
    expect(text()).toContain("No scholarship applications yet");
    expect(document.querySelector('a[href="/scholarship-finder"]')).not.toBeNull();
  });

  it("offers a retry when loading fails", async () => {
    api.list.mockRejectedValueOnce(new Error("down"));
    await render();
    expect(text()).toContain("We couldn’t load your applications");
    await click("Try again");
    expect(text()).toContain("BSc CSIT");
  });
});
