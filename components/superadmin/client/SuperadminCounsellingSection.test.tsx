/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import SuperadminCounsellingSection from "./SuperadminCounsellingSection";
import { staffCounsellingApi, type StaffBooking } from "@/services/counsellingSessionsApi";

jest.mock("@/services/counsellingSessionsApi", () => ({
  staffCounsellingApi: { list: jest.fn(), confirm: jest.fn(), decline: jest.fn(), complete: jest.fn() },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = staffCounsellingApi as unknown as Record<string, jest.Mock>;
const row = (over: Partial<StaffBooking>): StaffBooking => ({
  id: 1, student_name: "Asha Rai", student_email: "asha@example.test", student_phone: "", student_notes: "help me",
  interested_course: "Choosing a course", topic: "Choosing a course", session_mode: "online", session_date: "2099-12-20",
  session_time: "11:00", status: "pending", meeting_link: "", venue: "", staff_notes: "", cancel_reason: "", decline_reason: "", rating: 0, ...over,
});

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const click = async (label: string) => {
  const all = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent?.trim() === label);
  if (!all.length) throw new Error(`no button "${label}"`);
  await act(async () => { all[all.length - 1].click(); });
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
const render = async (rows: StaffBooking[]) => {
  api.list.mockResolvedValue(rows);
  await act(async () => { root.render(<SuperadminCounsellingSection />); });
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
});

describe("SuperadminCounsellingSection", () => {
  it("lists pending requests first and filters on the server", async () => {
    await render([row({})]);
    expect(api.list).toHaveBeenCalledWith("pending");
    expect(text()).toContain("Asha Rai");
    type('select[aria-label="Filter by status"]', "completed");
    await flush();
    expect(api.list).toHaveBeenLastCalledWith("completed");
  });

  it("confirms an online session with a meeting link", async () => {
    api.confirm.mockResolvedValue(undefined);
    await render([row({})]);
    await click("Confirm");
    type("#staff-link", "https://meet.example/abc");
    await click("Confirm session");
    expect(api.confirm).toHaveBeenCalledWith(1, "https://meet.example/abc", "");
  });

  it("asks for a venue for an in-person session", async () => {
    api.confirm.mockResolvedValue(undefined);
    await render([row({ session_mode: "in_person" })]);
    await click("Confirm");
    expect(document.querySelector("#staff-link")).toBeNull();
    type("#staff-venue", "Putalisadak office");
    await click("Confirm session");
    expect(api.confirm).toHaveBeenCalledWith(1, "", "Putalisadak office");
  });

  it("declines with a reason", async () => {
    api.decline.mockResolvedValue(undefined);
    await render([row({})]);
    await click("Decline");
    type("#staff-text", "No slots that week");
    await click("Decline session");
    expect(api.decline).toHaveBeenCalledWith(1, "No slots that week");
  });

  it("completes a confirmed session with notes", async () => {
    api.complete.mockResolvedValue(undefined);
    await render([row({ status: "confirmed" })]);
    await click("Mark completed");
    type("#staff-text", "Shortlist three colleges.");
    await click("Save as completed");
    expect(api.complete).toHaveBeenCalledWith(1, "Shortlist three colleges.");
  });

  it("shows the server's reason when an action fails and keeps the dialog", async () => {
    api.confirm.mockRejectedValue(new Error("This session has changed since you opened it"));
    await render([row({})]);
    await click("Confirm");
    type("#staff-link", "https://meet.example/abc");
    await click("Confirm session");
    expect(text()).toContain("This session has changed since you opened it");
    expect(document.querySelector("#staff-link")).not.toBeNull();
  });

  it("says so when there is nothing to do", async () => {
    await render([]);
    expect(text()).toContain("No counselling requests here");
  });
});
