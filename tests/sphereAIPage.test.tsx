/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import SphereAIPage from "@/components/sphere-ai/SphereAIPage";
import { streamSphereAIChat } from "@/services/api";
import type { SphereAIStreamHandlers } from "@/services/api.types";

/**
 * The two events that only exist while an answer is being written: the search
 * status shown before the model has said anything, and the replace that swaps
 * the raw streamed text for the validated answer.
 *
 * The stream is mocked at the service boundary, so these assert what the page
 * does with each event, not how the parser splits the wire format.
 */

jest.mock("next/navigation", () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

// react-markdown and remark-gfm ship ESM only; the page just needs them to
// render text, so a pass-through stands in for both.
jest.mock("react-markdown", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("remark-gfm", () => ({ __esModule: true, default: () => {} }));

jest.mock("@/services/api", () => ({
  streamSphereAIChat: jest.fn(),
}));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const streamMock = streamSphereAIChat as jest.Mock;
const stopMock = jest.fn();

let container: HTMLElement;
let root: Root;
let handlers: SphereAIStreamHandlers;

beforeAll(() => {
  // The page scrolls the message list after every update; jsdom has no layout.
  Element.prototype.scrollTo = jest.fn();
});

beforeEach(() => {
  jest.useFakeTimers();
  stopMock.mockClear();
  streamMock.mockReset();
  streamMock.mockImplementation(
    (_message, _history, h: SphereAIStreamHandlers) => {
      handlers = h;
      return stopMock;
    },
  );
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<SphereAIPage />);
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

function type(value: string) {
  const input = container.querySelector("input") as HTMLInputElement;
  const setValue = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )!.set!;
  act(() => {
    setValue.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function send(message: string) {
  type(message);
  const form = container.querySelector("form")!;
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

it("shows the backend search status under the three dots", async () => {
  await send("KIST");
  expect(container.textContent).not.toContain("Searching colleges and courses…");

  act(() => handlers.onStatus("Searching colleges and courses…"));

  expect(container.textContent).toContain("Searching colleges and courses…");
});

it("overwrites the streaming bubble when the backend sends a replace", async () => {
  await send("KIST");

  const raw = `{"answer":"KIST offers BIT [College: KIST College]","sources":["College: KIST College"]}`;
  act(() => handlers.onToken(raw));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });
  expect(container.textContent).toContain('"answer"');

  act(() => handlers.onReplace("KIST offers BIT [College: KIST College]"));

  expect(container.textContent).toContain("KIST offers BIT [College: KIST College]");
  expect(container.textContent).not.toContain('"answer"');

  act(() => handlers.onDone());
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });
  expect(container.textContent).toContain("KIST offers BIT");
});
