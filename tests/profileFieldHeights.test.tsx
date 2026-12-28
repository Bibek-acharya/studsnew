/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import ProfileSection from "@/components/user/dashboard/sections/ProfileSection";

/**
 * An empty profile value rendered as a collapsed sliver, because a read-only
 * value box got its height from its text. Every value box has to keep the
 * same height whether or not it has a value, and show a dash when empty.
 */
const profile = {
  id: 3, email: "student@example.com", first_name: "Ada", last_name: "Lovelace", middle_name: "", phone: "",
  alternate_phone: "", date_of_birth: "", gender: "", nationality: "", address: "", bio: "", role: "student",
  google_id: null, image_url: "", preferences: { role: "student", preferences: { onboarding_completed: true }, onboarding_completed: true },
};

jest.mock("@/services/api", () => ({
  apiService: {
    getProfile: jest.fn(() => Promise.resolve({ data: (globalThis as Record<string, unknown>).__profile })),
    updateProfile: jest.fn(),
    getEducationEntries: jest.fn(() => Promise.resolve({ data: [{ id: 1, level: "", institutionName: "", boardUniversity: "", country: "", stream: "", startYear: "", endYear: "", gradingSystem: "GPA", grade: "" }] })),
    getDashboardStats: jest.fn(() => Promise.resolve({ data: { profile_completion: 10 } })),
    savePreferences: jest.fn(),
    createEducationEntry: jest.fn(),
    updateEducationEntry: jest.fn(),
    deleteEducationEntry: jest.fn(),
    uploadProfilePicture: jest.fn(),
  },
  getImageUrl: (v: string) => v,
  stripHtml: (v: string) => v,
}));
jest.mock("@/services/AuthContext", () => ({ useAuth: () => ({ user: { id: 3, first_name: "Ada", last_name: "Lovelace" }, setUser: jest.fn() }) }));
jest.mock("@/components/user/dashboard/profile/DocumentsTab", () => ({ __esModule: true, default: () => <div>documents tab</div> }));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as Record<string, unknown>).__profile = profile;

let root: Root;
let box: HTMLDivElement;
beforeEach(() => {
  box = document.createElement("div");
  document.body.appendChild(box);
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
});

const flush = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); });
const tab = async (label: RegExp) => {
  const b = Array.from(box.querySelectorAll("button")).find((x) => label.test(x.textContent ?? ""));
  if (!b) throw new Error(`no tab ${label}`);
  await act(async () => { b.click(); });
  await flush();
};
const readOnlyValues = () => Array.from(box.querySelectorAll("p")).filter((p) => p.className.includes("bg-slate-50") && p.className.includes("border-slate-200"));

test("empty personal values keep the same height as filled ones and show a dash", async () => {
  await act(async () => { root.render(<ProfileSection />); });
  await flush();
  const values = readOnlyValues();
  expect(values.length).toBeGreaterThanOrEqual(12);
  for (const v of values) expect(v.className).toContain("min-h-[46px]");
  const empty = values.filter((v) => v.textContent === "–");
  expect(empty.length).toBeGreaterThan(0);
  expect(values.some((v) => v.textContent === "Ada")).toBe(true);
});

test("empty education values keep the same height too", async () => {
  await act(async () => { root.render(<ProfileSection />); });
  await flush();
  await tab(/Education/);
  const values = readOnlyValues();
  expect(values.length).toBeGreaterThanOrEqual(9);
  for (const v of values) {
    expect(v.className).toContain("min-h-[46px]");
    expect(v.textContent).not.toBe("");
  }
});

test("edit-mode inputs and selects match the height of the value boxes", async () => {
  await act(async () => { root.render(<ProfileSection />); });
  await flush();
  await act(async () => { Array.from(box.querySelectorAll("button")).find((b) => /Edit/.test(b.textContent ?? ""))!.click(); });
  const controls = Array.from(box.querySelectorAll("input[type=text], input[type=date], input[type=tel], input[type=email], select"));
  const sized = controls.filter((c) => (c as HTMLElement).className.includes("border-slate-200 px-3 py-2"));
  expect(sized.length).toBeGreaterThan(8);
  for (const c of sized) expect((c as HTMLElement).className).toContain("h-[46px]");
});

test("the documents tab shows the documents component", async () => {
  await act(async () => { root.render(<ProfileSection />); });
  await flush();
  await tab(/Documents/);
  expect(box.textContent).toContain("documents tab");
});

test("saved answers show under their question, and unanswered ones are not made up", async () => {
  const saved = profile.preferences.preferences as Record<string, unknown>;
  Object.assign(saved, {
    current_status: "bachelor", current_course: "BCA", district: "Kaski", goals: ["Find a job", "Study abroad"],
    course: "Old popup course", tuition_budget_range: "<50000",
  });
  await act(async () => { root.render(<ProfileSection />); });
  await flush();
  await tab(/Budget/);
  const shown = Object.fromEntries(Array.from(box.querySelectorAll(".p-4 > p:first-child")).map((p) => [p.textContent, p.nextElementSibling?.textContent]));
  expect(shown).toEqual({
    "Current Status": "Bachelor’s student", "Your course": "BCA", "Where is your college?": "Kaski",
    "Your goals": "Find a job, Study abroad", Course: "Old popup course",
  });
  const values = readOnlyValues().map((v) => v.textContent);
  // Only the tuition budget was answered of the eight.
  expect(values.filter((v) => v !== "–")).toEqual(["Under Rs. 50,000"]);
  expect(values).toHaveLength(8);
});
