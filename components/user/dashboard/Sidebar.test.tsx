/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import Sidebar from "./Sidebar";

let mockPath = "/user/dashboard";
jest.mock("next/navigation", () => ({ usePathname: () => mockPath }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("./notifications-context", () => ({ useStudentNotifications: () => ({ unreadCount: 0 }) }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let box: HTMLDivElement;
const mount = async (path: string) => {
  mockPath = path;
  await act(async () => {
    root.render(<Sidebar sidebarOpen setSidebarOpen={() => {}} onLogoutClick={() => {}} />);
  });
};
const toggle = () => box.querySelector("button[aria-controls=study-resources-group]") as HTMLButtonElement;
const links = () => Array.from(box.querySelectorAll("#study-resources-group a"));

beforeEach(() => {
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => { act(() => root.unmount()); box.remove(); });

describe("Sidebar Study Resources group", () => {
  it("is collapsed away from its pages and opens on click", async () => {
    await mount("/user/dashboard");
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(links()).toHaveLength(0);
    await act(async () => { toggle().click(); });
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(links().map((a) => a.textContent)).toEqual([
      "Study Notes", "Past Questions", "Model Questions", "Syllabus", "Video Lectures", "Mock Tests",
    ]);
    expect(links().map((a) => a.getAttribute("href"))).toContain("/user/dashboard/mock-tests");
  });

  it("is open on a study page with that page marked current", async () => {
    await mount("/user/dashboard/syllabus");
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    const current = links().filter((a) => a.getAttribute("aria-current") === "page");
    expect(current.map((a) => a.textContent)).toEqual(["Syllabus"]);
  });

  it("can be collapsed even on a study page", async () => {
    await mount("/user/dashboard/study-notes");
    await act(async () => { toggle().click(); });
    expect(links()).toHaveLength(0);
  });
});
