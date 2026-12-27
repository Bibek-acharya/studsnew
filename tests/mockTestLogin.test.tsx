/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import MockTestRunner from "@/components/studyResources/mockTests/MockTestRunner";

// The real one is ESM, which this jest setup does not transform.
jest.mock("isomorphic-dompurify", () => ({ sanitize: (html: string) => html, addHook: jest.fn() }));

const replace = jest.fn();
const router = { replace };
jest.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/study-resources/mock-test/3",
}));
jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}));

test("a visitor refused a gated paper goes to login, not the landing page", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 401,
    text: async () => JSON.stringify({ message: "Sign in" }),
  }) as never;
  const expired = jest.fn();
  window.addEventListener("auth-expired", expired);

  await act(async () => {
    createRoot(document.createElement("div")).render(<MockTestRunner testId={3} />);
  });

  expect(replace).toHaveBeenCalledWith(
    "/login?redirect=%2Fstudy-resources%2Fmock-test%2F3",
  );
  expect(expired).not.toHaveBeenCalled();
});
