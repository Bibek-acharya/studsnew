/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import CounsellingPage from "./CounsellingPage";
import { counsellingSessionsApi, type CounsellingSession } from "@/services/counsellingSessionsApi";

jest.mock("@/services/counsellingSessionsApi", () => ({
  counsellingSessionsApi: {
    list: jest.fn(), book: jest.fn(), reschedule: jest.fn(), cancel: jest.fn(), rate: jest.fn(),
  },
}));
jest.mock("./InvitationsTab", () => ({ __esModule: true, default: () => <div>invitations tab</div> }));
jest.mock("@/services/counsellingInvitationsApi", () => ({
  studentInvitationsApi: { list: jest.fn(() => Promise.resolve([])) },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = counsellingSessionsApi as unknown as Record<string, jest.Mock>;

const session = (over: Partial<CounsellingSession>): CounsellingSession => ({
  id: 1, source: "platform", topic: "Choosing a course", college: "StudSphere", mode: "online",
  date: "2099-12-20", time: "11:00", status: "pending", meetingLink: "", venue: "", notes: "help me pick", phone: "",
  staffNotes: "", declineReason: "", rating: 0, upcoming: true, canReschedule: true, canCancel: true, ...over,
});
const data = [
  session({}),
  session({ id: 2, topic: "Scholarships", status: "confirmed", meetingLink: "https://meet.example/abc" }),
  session({ id: 31, source: "college", topic: "Open day", college: "Himalayan College", canReschedule: false }),
  session({ id: 3, topic: "Entrance prep", status: "completed", upcoming: false, canReschedule: false, canCancel: false, staffNotes: "Shortlist three colleges." }),
];

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const buttons = (label: string) =>
  Array.from(document.querySelectorAll("button")).filter((b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);
const click = async (label: string, which: "first" | "last" = "last") => {
  const all = buttons(label);
  if (!all.length) throw new Error(`no button "${label}"`);
  await act(async () => { (which === "first" ? all[0] : all[all.length - 1]).click(); });
  await flush();
};
const type = (selector: string, value: string) => {
  const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
};
const render = async () => {
  await act(async () => { root.render(<CounsellingPage />); });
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

describe("CounsellingPage", () => {
  it("splits upcoming and past with counts", async () => {
    await render();
    expect(text()).toContain("Upcoming (3)");
    expect(text()).toContain("Past (1)");
    expect(text()).toContain("Choosing a course");
    expect(text()).not.toContain("Entrance prep");
    await click("Past (1)");
    expect(text()).toContain("Entrance prep");
    expect(text()).toContain("Shortlist three colleges.");
  });

  it("has no counsellors tab", async () => {
    await render();
    expect(text()).not.toContain("Counsellors");
    expect(text()).toContain("College invitations");
  });

  it("shows Join only for a session with a link", async () => {
    await render();
    const links = Array.from(document.querySelectorAll("a")).filter((a) => a.textContent?.includes("Join session"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://meet.example/abc"]);
  });

  it("offers Reschedule for platform sessions only", async () => {
    await render();
    expect(buttons("Reschedule")).toHaveLength(2);
    expect(buttons("Cancel session")).toHaveLength(3);
  });

  it("books a session", async () => {
    api.book.mockResolvedValue(undefined);
    await render();
    await click("Book a session", "first");
    type("#booking-date", "2099-12-21");
    await click("11:00 AM");
    type("#booking-notes", "  Which college?  ");
    await click("Confirm booking");
    expect(api.book).toHaveBeenCalledWith({ topic: "Choosing a course", mode: "online", date: "2099-12-21", time: "11:00", notes: "Which college?", phone: "" });
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("asks for a phone number only for a phone session", async () => {
    await render();
    await click("Book a session", "first");
    expect(document.querySelector("#booking-phone")).toBeNull();
    await click("Phone");
    type("#booking-date", "2099-12-21");
    await click("11:00 AM");
    type("#booking-notes", "Help me choose a course");
    await click("Confirm booking");
    expect(text()).toContain("Enter a phone number we can call.");
    expect(api.book).not.toHaveBeenCalled();
    type("#booking-phone", "9800000000");
    await click("Confirm booking");
    expect(api.book).toHaveBeenCalledTimes(1);
  });

  it("asks for a few words about what the student needs", async () => {
    await render();
    await click("Book a session", "first");
    type("#booking-date", "2099-12-21");
    await click("11:00 AM");
    type("#booking-notes", "Hi");
    await click("Confirm booking");
    expect(text()).toContain("at least 10 characters");
    expect(api.book).not.toHaveBeenCalled();
  });

  it("refuses a Saturday before sending", async () => {
    await render();
    await click("Book a session", "first");
    type("#booking-date", "2099-12-19");
    expect(text()).toContain("aren’t available on Saturdays");
    await click("Confirm booking");
    expect(api.book).not.toHaveBeenCalled();
  });

  it("keeps the form when booking fails", async () => {
    api.book.mockRejectedValue(new Error("You already have a session at that date and time"));
    await render();
    await click("Book a session", "first");
    type("#booking-date", "2099-12-21");
    await click("11:00 AM");
    type("#booking-notes", "Which college?");
    await click("Confirm booking");
    expect(text()).toContain("You already have a session at that date and time");
    expect((document.querySelector("#booking-notes") as HTMLTextAreaElement).value).toBe("Which college?");
  });

  it("reschedules with the current details filled in", async () => {
    api.reschedule.mockResolvedValue(undefined);
    await render();
    await click("Reschedule", "first");
    expect((document.querySelector("#booking-date") as HTMLInputElement).value).toBe("2099-12-20");
    type("#booking-date", "2099-12-22");
    await click("2:00 PM");
    await click("Save new time");
    expect(api.reschedule).toHaveBeenCalledWith(1, expect.objectContaining({ date: "2099-12-22", time: "14:00", notes: "help me pick" }));
  });

  it("cancels only after confirmation, passing the reason", async () => {
    api.cancel.mockResolvedValue(undefined);
    await render();
    await click("Cancel session", "first");
    expect(api.cancel).not.toHaveBeenCalled();
    type("#cancel-reason", "exam clash");
    await click("Yes, cancel it");
    expect(api.cancel).toHaveBeenCalledWith(expect.objectContaining({ id: 1, source: "platform" }), "exam clash");
  });

  it("rates a completed session", async () => {
    api.rate.mockResolvedValue(undefined);
    await render();
    await click("Past (1)");
    await click("4 stars");
    expect(api.rate).toHaveBeenCalledWith(3, 4);
  });

  it("switches to the invitations tab", async () => {
    await render();
    await click("College invitations");
    expect(text()).toContain("invitations tab");
  });

  it("offers a retry when loading fails", async () => {
    api.list.mockRejectedValueOnce(new Error("down"));
    await render();
    expect(text()).toContain("We couldn’t load your sessions");
    await click("Try again");
    expect(text()).toContain("Choosing a course");
  });
});
