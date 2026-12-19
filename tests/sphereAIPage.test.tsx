/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import SphereAIPage from "@/components/sphere-ai/SphereAIPage";
import { streamSphereAIChat, sendSphereAIFeedback } from "@/services/api";
import type { SphereAIStreamHandlers } from "@/services/api.types";

/**
 * The two events that only exist while an answer is being written: the search
 * status shown before the model has said anything, and the replace that swaps
 * the streamed answer text for the validated answer.
 *
 * The stream is mocked at the service boundary, so these assert what the page
 * does with each event, not how the parser splits the wire format.
 */

jest.mock("next/navigation", () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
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
  sendSphereAIFeedback: jest.fn(),
}));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const streamMock = streamSphereAIChat as jest.Mock;
const feedbackMock = sendSphereAIFeedback as jest.Mock;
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
  localStorage.clear();
  stopMock.mockClear();
  streamMock.mockReset();
  feedbackMock.mockReset();
  feedbackMock.mockResolvedValue(undefined);
  streamMock.mockImplementation(
    (_message, _history, h: SphereAIStreamHandlers) => {
      handlers = h;
      return stopMock;
    },
  );
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  jest.useRealTimers();
});

function renderPage() {
  act(() => {
    root.render(<SphereAIPage />);
  });
}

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
  renderPage();
  await send("KIST");
  expect(container.textContent).not.toContain("Searching colleges and courses…");

  act(() => handlers.onStatus("Searching colleges and courses…"));

  expect(container.textContent).toContain("Searching colleges and courses…");
});

it("overwrites the streaming bubble when the backend sends a replace", async () => {
  renderPage();
  await send("KIST");

  // The backend extracts the answer out of the forced-JSON reply, so tokens
  // are plain answer text, never the JSON envelope.
  act(() => handlers.onToken("KIST offers BIT "));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });
  expect(container.textContent).toContain("KIST offers BIT");
  expect(container.textContent).not.toContain('"answer"');

  act(() => handlers.onReplace("KIST offers BIT [College: KIST College]"));

  // The citation marker is hidden from the text; the source shows as a chip.
  expect(container.textContent).toContain("KIST offers BIT");
  expect(container.textContent).not.toContain("[College:");

  act(() => handlers.onDone());
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });
  expect(container.textContent).toContain("KIST offers BIT");
});

it("renders cited sources as link chips under the answer", async () => {
  renderPage();
  await send("KIST");

  act(() => handlers.onReplace("KIST offers BIT [College: KIST College]"));
  act(() =>
    handlers.onSources([
      {
        label: "College: KIST College",
        url: "/find-college/12",
        type: "college",
      },
    ]),
  );
  act(() => handlers.onDone());
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });

  const chip = Array.from(container.querySelectorAll("a")).find((a) =>
    a.textContent?.includes("KIST College"),
  );
  expect(chip).toBeDefined();
  expect(chip!.textContent).not.toContain("College: ");
  expect(chip!.getAttribute("href")).toBe("/find-college/12");
});

it("posts thumbs feedback once for a finished answer and confirms it", async () => {
  renderPage();
  await send("KIST");

  act(() => handlers.onReplace("KIST offers BIT"));
  // A streaming answer is not finished, so there is nothing to rate yet.
  expect(container.querySelector('button[aria-label="Bad answer"]')).toBeNull();

  act(() => handlers.onDone());
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });

  const down = container.querySelector(
    'button[aria-label="Bad answer"]',
  ) as HTMLButtonElement;
  expect(down).not.toBeNull();
  await act(async () => {
    down.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  expect(feedbackMock).toHaveBeenCalledTimes(1);
  expect(feedbackMock).toHaveBeenCalledWith("KIST", "KIST offers BIT", "down");

  // The confirmed state replaces the buttons: the same answer cannot be rated twice.
  expect(container.querySelector('button[aria-label="Bad answer"]')).toBeNull();
  expect(container.querySelector('button[aria-label="Good answer"]')).toBeNull();
  expect(container.textContent).toContain("Thanks for the feedback");
});

it("keeps the error in the chat and retries the last question", async () => {
  const stream = jest.fn(
    (_message: string, _history: unknown, h: SphereAIStreamHandlers) => {
      h.onError("Something went wrong.");
      return () => {};
    },
  );
  streamMock.mockImplementation(stream);

  renderPage();
  await send("KIST");
  expect(container.textContent).toContain("Something went wrong.");

  const retry = Array.from(container.querySelectorAll("button")).find((b) =>
    /retry/i.test(b.textContent ?? ""),
  )!;
  await act(async () => {
    retry.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  expect(stream).toHaveBeenCalledTimes(2);
  expect(stream.mock.calls[1][0]).toBe("KIST");
});

it("removes the empty bubble when stopped", async () => {
  renderPage();
  await send("KIST");
  expect(container.querySelectorAll(".animate-bounce").length).toBe(3);

  const stop = container.querySelector(
    'button[aria-label="Stop"]',
  ) as HTMLButtonElement;
  act(() => {
    stop.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  expect(stopMock).toHaveBeenCalled();
  expect(container.querySelectorAll(".animate-bounce").length).toBe(0);
  // Only the header logo is left: the empty AI bubble is gone, not just idle.
  expect(container.querySelectorAll('img[alt="StudSphere"]').length).toBe(1);
});

it("marks a stopped bubble that already has text", async () => {
  renderPage();
  await send("KIST");
  act(() => handlers.onToken("KIST offers BIT"));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(200);
  });

  const stop = container.querySelector(
    'button[aria-label="Stop"]',
  ) as HTMLButtonElement;
  act(() => {
    stop.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  expect(container.textContent).toContain("KIST offers BIT");
  expect(container.textContent).toContain("Stopped");
});

it("shows one brand name in the header", () => {
  renderPage();
  expect(container.textContent).toContain("Sphere AI by Studsphere");
});

it("matches the header status to the stream", async () => {
  renderPage();
  expect(container.textContent).toContain("Online");

  await send("KIST");
  expect(container.textContent).toContain("Thinking…");

  act(() => handlers.onError("Something went wrong."));
  expect(container.textContent).toContain("Offline");

  await send("KIST");
  expect(container.textContent).toContain("Thinking…");
});

it("restores the conversation from localStorage", () => {
  localStorage.setItem(
    "studsphere_ai_chat_v1",
    JSON.stringify([{ role: "user", text: "KIST" }]),
  );

  renderPage();

  expect(container.textContent).toContain("KIST");
});

it("clears the conversation with New chat", async () => {
  localStorage.setItem(
    "studsphere_ai_chat_v1",
    JSON.stringify([{ role: "user", text: "KIST" }]),
  );
  renderPage();
  expect(container.textContent).toContain("KIST");

  const newChat = container.querySelector(
    'button[aria-label="New chat"]',
  ) as HTMLButtonElement;
  await act(async () => {
    newChat.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });

  expect(container.textContent).toContain("Where should we start?");
  expect(container.textContent).not.toContain("KIST");
  expect(localStorage.getItem("studsphere_ai_chat_v1")).toBeNull();
});

function clickText(text: string) {
  const matches = (node: HTMLElement) => node.textContent?.trim() === text;
  // Buttons first: a wrapper div around a lone button reads the same text.
  const target =
    Array.from(container.querySelectorAll<HTMLElement>("button")).find(
      matches,
    ) ??
    Array.from(container.querySelectorAll<HTMLElement>("div")).find(matches);
  if (!target) throw new Error(`Nothing on the page reads "${text}"`);
  act(() => {
    target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

it("turns Find Colleges into a guided flow that sends the composed question", () => {
  renderPage();

  clickText("Find Colleges");

  clickText("+2");
  clickText("BSc CSIT");
  clickText("Kathmandu");

  expect(streamMock).toHaveBeenCalledTimes(1);
  expect(streamMock.mock.calls[0][0]).toBe(
    "Find colleges in Kathmandu for BSc CSIT at +2 level.",
  );
  expect(container.textContent).toContain(
    "Find colleges in Kathmandu for BSc CSIT at +2 level.",
  );
});

it("closes the guided flow on Skip without sending anything", () => {
  renderPage();

  clickText("Find Colleges");
  clickText("Skip");

  expect(streamMock).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Scholarships");
  expect(container.textContent).toContain("Where should we start?");
});

it("keeps sending the prompt from the other starter cards", () => {
  renderPage();

  clickText("Scholarships");

  expect(streamMock).toHaveBeenCalledTimes(1);
  expect(streamMock.mock.calls[0][0]).toContain("What scholarships");
});

it("keeps only the last 50 messages", () => {
  const many = Array.from({ length: 60 }, (_, i) => ({
    role: "user",
    text: `message ${i}`,
  }));
  localStorage.setItem("studsphere_ai_chat_v1", JSON.stringify(many));

  renderPage();

  expect(container.querySelectorAll("div.bg-brand-blue").length).toBe(50);
  expect(container.textContent).not.toContain("message 9");
  expect(container.textContent).toContain("message 59");
  expect(
    JSON.parse(localStorage.getItem("studsphere_ai_chat_v1")!).length,
  ).toBe(50);
});
