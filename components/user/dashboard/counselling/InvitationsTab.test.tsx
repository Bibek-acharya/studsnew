/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import InvitationsTab from "./InvitationsTab";
import { studentInvitationsApi, type StudentInvitation } from "@/services/counsellingInvitationsApi";

jest.mock("@/services/counsellingInvitationsApi", () => ({
  studentInvitationsApi: { list: jest.fn(), respond: jest.fn() },
}));
jest.mock("@/services/myApplicationsApi", () => ({ myApplicationsApi: { messageCollege: jest.fn() } }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = studentInvitationsApi as unknown as Record<string, jest.Mock>;
const notify = jest.fn();
const onChanged = jest.fn();

const inv = (over: Partial<StudentInvitation>): StudentInvitation => ({
  id: 1, title: "Open day for CSIT", topic: "Admission process", college: "Himalayan College", institutionId: 55,
  date: "2099-12-22", time: "16:00", duration: 45, mode: "online", meetingLink: "", venue: "", description: "Meet the team", prep: "Bring questions",
  seats: 10, seatsLeft: 4, open: false, state: "pending", ...over,
});

let root: Root;
let box: HTMLDivElement;
const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const text = () => document.body.textContent ?? "";
const buttons = (label: string) => Array.from(document.querySelectorAll("button")).filter((b) => b.textContent?.trim() === label);
const click = async (label: string) => {
  const all = buttons(label);
  if (!all.length) throw new Error(`no button "${label}"`);
  await act(async () => { all[all.length - 1].click(); });
  await flush();
};
const render = async (list: StudentInvitation[]) => {
  api.list.mockResolvedValue(list);
  await act(async () => { root.render(<InvitationsTab notify={notify} onChanged={onChanged} />); });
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

describe("InvitationsTab", () => {
  it("shows the invitation without a meeting link before it is accepted", async () => {
    await render([inv({})]);
    expect(text()).toContain("Open day for CSIT");
    expect(text()).toContain("Himalayan College");
    expect(text()).toContain("Bring questions");
    expect(text()).not.toContain("Join session");
  });

  it("accepts and refreshes", async () => {
    api.respond.mockResolvedValue(undefined);
    await render([inv({})]);
    await click("Accept invitation");
    expect(api.respond).toHaveBeenCalledWith(1, "accept");
    expect(api.list).toHaveBeenCalledTimes(2);
    expect(onChanged).toHaveBeenCalled();
  });

  it("declines", async () => {
    api.respond.mockResolvedValue(undefined);
    await render([inv({})]);
    await click("Decline");
    expect(api.respond).toHaveBeenCalledWith(1, "decline");
  });

  it("shows Join and lets the student back out once accepted", async () => {
    api.respond.mockResolvedValue(undefined);
    await render([inv({ state: "accepted", meetingLink: "https://meet.example/private" })]);
    const join = Array.from(document.querySelectorAll("a")).find((a) => a.textContent?.includes("Join session"));
    expect(join?.getAttribute("href")).toBe("https://meet.example/private");
    await click("Can’t make it");
    expect(api.respond).toHaveBeenCalledWith(1, "undo");
  });

  it("offers a seat in an open session, with the seats left", async () => {
    await render([inv({ open: true })]);
    expect(text()).toContain("4 seats left");
    expect(buttons("Book my seat")).toHaveLength(1);
    expect(buttons("Decline")).toHaveLength(1);
  });

  it("disables booking when the session is full", async () => {
    await render([inv({ open: true, seatsLeft: 0 })]);
    expect(buttons("Session full")[0].disabled).toBe(true);
  });

  it("lists declined invitations separately, with an undo", async () => {
    api.respond.mockResolvedValue(undefined);
    await render([inv({ state: "declined" })]);
    expect(text()).toContain("Declined");
    await click("Undo");
    expect(api.respond).toHaveBeenCalledWith(1, "undo");
  });

  it("reports the server's reason when the last seat went to someone else", async () => {
    api.respond.mockRejectedValue(new Error("All the seats for this session have been taken"));
    await render([inv({ open: true })]);
    await click("Book my seat");
    expect(notify).toHaveBeenCalledWith("All the seats for this session have been taken", "error");
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("opens a message box to the college", async () => {
    await render([inv({})]);
    await click("Ask the college");
    expect(document.querySelector("#message-college-text")).not.toBeNull();
  });

  it("has an empty state and a retry", async () => {
    await render([]);
    expect(text()).toContain("No invitations right now");
    act(() => root.unmount());
    root = createRoot(box);
    api.list.mockRejectedValueOnce(new Error("down"));
    await act(async () => { root.render(<InvitationsTab notify={notify} onChanged={onChanged} />); });
    await flush();
    expect(text()).toContain("We couldn’t load your invitations");
  });
});
