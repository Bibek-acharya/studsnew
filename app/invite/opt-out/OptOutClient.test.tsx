/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";

jest.mock("@/services/api", () => ({ apiRequest: jest.fn() }));

import OptOutClient from "./OptOutClient";
import OptOutPage, { metadata } from "./page";
import { invitesApi, InviteError } from "@/services/invitesApi";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement | null = null;
let optOut: jest.SpyInstance;

async function render(token: string) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(<OptOutClient token={token} />);
  });
}

const button = () =>
  Array.from(document.querySelectorAll("button")).find((b) => /Stop invite emails|Stopping/.test(b.textContent ?? ""));

async function press() {
  await act(async () => {
    button()!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

const text = () => document.body.textContent ?? "";

beforeEach(() => {
  optOut = jest.spyOn(invitesApi, "optOut").mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  jest.restoreAllMocks();
});

describe("invite opt-out", () => {
  it("is not indexed", () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it("passes the token from the query string, and nothing for a repeated one", async () => {
    const one = await OptOutPage({ searchParams: Promise.resolve({ token: "abc" }) });
    expect(one.props.token).toBe("abc");
    const two = await OptOutPage({ searchParams: Promise.resolve({ token: ["a", "b"] }) });
    expect(two.props.token).toBe("");
  });

  it("makes no request before the click", async () => {
    await render("tok");
    expect(button()).toBeTruthy();
    expect(optOut).not.toHaveBeenCalled();
  });

  it("posts the token on click and confirms", async () => {
    await render("tok");
    await press();
    expect(optOut).toHaveBeenCalledWith("tok");
    expect(text()).toContain("You won’t get any more invite emails");
    expect(button()).toBeUndefined();
  });

  it("a double click posts once", async () => {
    optOut.mockReturnValue(new Promise(() => {}));
    await render("tok");
    const b = button()!;
    await act(async () => {
      b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(optOut).toHaveBeenCalledTimes(1);
  });

  it("a missing token is an invalid link", async () => {
    await render("");
    expect(text()).toContain("This link is invalid or has expired");
    expect(button()).toBeUndefined();
    expect(optOut).not.toHaveBeenCalled();
  });

  it.each(["invalid_token"])("a %s answer is an invalid link", async (code) => {
    optOut.mockRejectedValue(new InviteError("x", code));
    await render("tok");
    await press();
    expect(text()).toContain("This link is invalid or has expired");
  });

  it.each([
    ["rate_limited", "Too many attempts. Please wait a while and try again."],
    ["internal", "Something went wrong. Please try again."],
  ])("a %s failure can be retried", async (code, message) => {
    optOut.mockRejectedValueOnce(new InviteError("x", code));
    await render("tok");
    await press();
    expect(text()).toContain(message);
    await press();
    expect(optOut).toHaveBeenCalledTimes(2);
    expect(text()).toContain("You won’t get any more invite emails");
  });
});
