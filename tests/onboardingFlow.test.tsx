/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import HomeClientWrapper from "@/components/education/HomeClientWrapper";
import { readDraft, writeDraft } from "@/components/onboarding/draft";

const mockPush = jest.fn();
const mockRouter = { push: mockPush, replace: jest.fn() };
const mockSetUser = jest.fn();
const mockAuth = {
  user: { id: 7, role: "student" },
  isAuthenticated: true,
  loading: false,
  setUser: mockSetUser,
};
const mockGetProfile = jest.fn();
const mockSavePreferences = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("@/services/AuthContext", () => ({ useAuth: () => mockAuth }));
jest.mock("@/components/project-shiksha/ShikshaPopup", () => ({ __esModule: true, default: () => null }));
jest.mock("@/services/api", () => ({
  apiService: {
    getProfile: (...args: unknown[]) => mockGetProfile(...args),
    savePreferences: (...args: unknown[]) => mockSavePreferences(...args),
  },
}));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

const render = (node: React.ReactNode) => act(async () => root.render(node));

const click = (text: string) =>
  act(async () => {
    const button = [...host.querySelectorAll("button")].find((item) =>
      (item.getAttribute("aria-label") ?? item.textContent ?? "").startsWith(text),
    );
    if (!button) throw new Error(`No button "${text}" in: ${host.textContent}`);
    button.click();
  });

const profile = (preferences: unknown, role = "student") =>
  mockGetProfile.mockResolvedValue({ data: { role, preferences } });

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  mockSavePreferences.mockResolvedValue({});
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("onboarding page", () => {
  test("saves this path's answers and clears the ones it does not ask", async () => {
    profile({ preferences: { target_level: "Bachelor", goals: ["Find a job"] } });
    await render(<OnboardingFlow />);

    await click("SEE student");
    await click("Next");
    await click("Appearing this year");
    // Leaving and coming back resumes on the same card.
    await act(async () => root.unmount());
    root = createRoot(host);
    await render(<OnboardingFlow />);
    expect(host.textContent).toContain("2 of 5");

    await click("Next");
    await click("Where do you want to study?: Select a district");
    await click("Kaski");
    await click("Next");
    await click("SEE result");
    await click("Scholarships");
    await click("Next");
    await click("Skip");

    const [saved] = mockSavePreferences.mock.calls[0];
    expect(saved).toMatchObject({
      preference_role: "student",
      preference_flow: "onboarding",
      preferences: {
        current_status: "see",
        study_stage: "Appearing this year",
        district: "Kaski",
        notification_topics: ["SEE result", "Scholarships"],
        goals: null,
        heard_from: null,
      },
    });
    // The server keeps what it is not sent, so another screen's answer must not appear at all.
    expect(saved.preferences).not.toHaveProperty("target_level");
    expect(host.textContent).toContain("You’re all set!");
    expect(readDraft()).toBeNull();
  });

  test("changing status clears the previous status's answers", async () => {
    writeDraft({ card: 1, status: "see", answers: { study_stage: "Appearing this year", heard_from: "TikTok" } });
    await render(<OnboardingFlow />);
    await click("+2 student");
    expect(readDraft()).toEqual({ card: 1, status: "plus_two", answers: { heard_from: "TikTok" } });
  });

  test("shows an error when saving fails", async () => {
    writeDraft({ card: 5, status: "see", answers: {} });
    mockSavePreferences.mockRejectedValue(new Error("offline"));
    await render(<OnboardingFlow />);
    await click("Skip");
    expect(host.querySelector("[role=alert]")).not.toBeNull();
  });

  test("stops at the maximum number of choices", async () => {
    writeDraft({ card: 3, status: "parent", answers: {} });
    await render(<OnboardingFlow />);
    for (const choice of ["Teaching quality", "Affordable fees", "Close to home", "Good reputation"]) await click(choice);
    expect(readDraft()?.answers.priorities).toEqual(["Teaching quality", "Affordable fees", "Close to home"]);
  });
});

describe("home page", () => {
  test("sends a new student to the onboarding page once, not again after they close it", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    profile(null);
    await render(<HomeClientWrapper>home</HomeClientWrapper>);
    expect(mockPush).toHaveBeenCalledWith("/onboarding");

    mockPush.mockClear();
    writeDraft({ card: 3, status: "see", answers: {} });
    await render(<HomeClientWrapper key="again">home</HomeClientWrapper>);
    expect(mockPush).not.toHaveBeenCalled();
    expect(host.textContent).toBe("home");
  });

  test.each([
    ["finished students", { onboarding_completed: true }, "student"],
    ["other roles", null, "superadmin"],
  ])("leaves %s alone", async (_name, preferences, role) => {
    profile(preferences, role);
    await render(<HomeClientWrapper>home</HomeClientWrapper>);
    expect(mockPush).not.toHaveBeenCalled();
    expect(host.textContent).toBe("home");
  });
});
