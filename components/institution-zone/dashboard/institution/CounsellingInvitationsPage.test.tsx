/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import CounsellingInvitationsPage from "./CounsellingInvitationsPage";
import { collegeInvitationsApi, type CollegeInvitation } from "@/services/counsellingInvitationsApi";

jest.mock("@/services/counsellingInvitationsApi", () => ({
  collegeInvitationsApi: { list: jest.fn(), create: jest.fn(), cancel: jest.fn(), eligibleStudents: jest.fn() },
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = collegeInvitationsApi as unknown as Record<string, jest.Mock>;

const inv = (over: Partial<CollegeInvitation>): CollegeInvitation => ({
  id: 1, title: "Open day for CSIT", topic: "", date: "2099-12-22", time: "16:00", duration: 45, mode: "online",
  seats: 10, seatsLeft: 9, open: true, status: "active", responses: [{ name: "Asha Rai", state: "accepted" }], ...over,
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
const render = async (list: CollegeInvitation[]) => {
  api.list.mockResolvedValue(list);
  api.eligibleStudents.mockResolvedValue([{ id: 7, name: "Asha Rai" }]);
  await act(async () => { root.render(<CounsellingInvitationsPage />); });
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

describe("CounsellingInvitationsPage", () => {
  it("lists invitations with who responded", async () => {
    await render([inv({})]);
    expect(text()).toContain("Open day for CSIT");
    expect(text()).toContain("1 of 10 seats taken");
    expect(text()).toContain("Asha Rai");
  });

  it("creates an open session with seats", async () => {
    api.create.mockResolvedValue(undefined);
    await render([]);
    await click("New invitation");
    type("#inv-title", "Scholarship clinic");
    type("#inv-date", "2099-12-23");
    type("#inv-time", "15:00");
    type("#inv-link", "https://meet.example/x");
    type("#inv-seats", "25");
    await click("Send invitation");
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ title: "Scholarship clinic", date: "2099-12-23", time: "15:00", mode: "online", meeting_link: "https://meet.example/x", seats: 25, student_id: null }));
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("creates an invitation for one eligible student", async () => {
    api.create.mockResolvedValue(undefined);
    await render([]);
    await click("New invitation");
    type("#inv-audience", "7");
    expect(document.querySelector("#inv-seats")).toBeNull();
    type("#inv-title", "One-to-one");
    type("#inv-date", "2099-12-23");
    type("#inv-time", "15:00");
    type("#inv-link", "https://meet.example/x");
    await click("Send invitation");
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ student_id: 7 }));
  });

  it("asks for a venue when the session is in person", async () => {
    await render([]);
    await click("New invitation");
    type("#inv-mode", "in_person");
    expect(document.querySelector("#inv-link")).toBeNull();
    expect(document.querySelector("#inv-venue")).not.toBeNull();
  });

  it("keeps the form and shows the server's reason on failure", async () => {
    api.create.mockRejectedValue(new Error("Choose a date and time in the future"));
    await render([]);
    await click("New invitation");
    type("#inv-title", "Scholarship clinic");
    await click("Send invitation");
    expect(text()).toContain("Choose a date and time in the future");
    expect((document.querySelector("#inv-title") as HTMLInputElement).value).toBe("Scholarship clinic");
  });

  it("cancels only after confirmation", async () => {
    api.cancel.mockResolvedValue(undefined);
    await render([inv({})]);
    await click("Cancel invitation");
    expect(api.cancel).not.toHaveBeenCalled();
    await click("Yes, cancel it");
    expect(api.cancel).toHaveBeenCalledWith(1);
  });

  it("offers no cancel on an invitation that is already cancelled", async () => {
    await render([inv({ status: "cancelled" })]);
    expect(text()).toContain("Cancelled");
    expect(text()).not.toContain("Cancel invitation");
  });
});
