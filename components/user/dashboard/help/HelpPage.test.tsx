/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: { first_name: "Asha" } }),
}));
jest.mock("@/services/faq.api", () => ({
  faqApi: { getFAQCategories: jest.fn() },
}));
jest.mock("@/services/support.api", () => ({
  supportApi: {
    list: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    reply: jest.fn(),
    attachmentUrl: (id: number, mid: number) => `http://api/t/${id}/m/${mid}`,
  },
}));

import HelpPage from "./HelpPage";
import { faqApi } from "@/services/faq.api";
import { supportApi } from "@/services/support.api";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const faqMock = faqApi.getFAQCategories as jest.Mock;
const listMock = supportApi.list as jest.Mock;
const createMock = supportApi.create as jest.Mock;
const getMock = supportApi.get as jest.Mock;
const replyMock = supportApi.reply as jest.Mock;

const categories = [
  {
    id: 1,
    name: "Account & Login",
    description: "",
    order: 1,
    items: [
      { id: 11, category_id: 1, question: "How do I reset my password?", answer: "Use Forgot password.", order: 1 },
    ],
  },
  {
    id: 2,
    name: "Study Resources",
    description: "",
    order: 2,
    items: [
      { id: 21, category_id: 2, question: "How do I download notes?", answer: "Open the note and press Download.", order: 1 },
      { id: 22, category_id: 2, question: "Where are past papers?", answer: "Under Study resources.", order: 2 },
    ],
  },
];

const ticket = (id: number, status: string) => ({
  id,
  code: `SS-${1040 + id}`,
  topic: "resources",
  subject: `Subject ${id}`,
  status,
  last_preview: `Preview ${id}`,
  last_message_at: new Date().toISOString(),
});

let root: Root | null = null;
let container: HTMLElement | null = null;

async function render() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(<HelpPage />);
  });
  await flush();
  return container;
}

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

function byText(text: string | RegExp, selector = "button"): HTMLElement {
  const el = Array.from(document.querySelectorAll<HTMLElement>(selector)).find((n) =>
    typeof text === "string" ? n.textContent?.trim() === text : text.test(n.textContent ?? ""),
  );
  if (!el) throw new Error(`No ${selector} with text ${text}`);
  return el;
}

async function click(el: HTMLElement) {
  await act(async () => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function type(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
  await act(async () => {
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
}

const questions = () => Array.from(document.querySelectorAll("button[aria-expanded]")).map((b) => b.textContent);

beforeEach(() => {
  faqMock.mockResolvedValue({ success: true, data: categories });
  listMock.mockResolvedValue([ticket(1, "open"), ticket(2, "awaiting_student"), ticket(3, "resolved")]);
  createMock.mockReset();
  getMock.mockReset();
  replyMock.mockReset();
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  document.body.innerHTML = "";
});

describe("HelpPage FAQ", () => {
  it("greets the student and shows topic counts from the API", async () => {
    await render();
    expect(document.body.textContent).toContain("How can we help, Asha?");
    const resources = byText(/Study resources.*2 answers/);
    expect(resources.getAttribute("aria-pressed")).toBe("false");
    expect(byText(/Mock tests.*0 answers/)).toBeTruthy();
  });

  it("filters by topic, clears on a second click and via Clear filter", async () => {
    await render();
    expect(questions()).toHaveLength(3);
    const resources = byText(/Study resources.*answers/);
    await click(resources);
    expect(resources.getAttribute("aria-pressed")).toBe("true");
    expect(questions()).toHaveLength(2);
    await click(resources);
    expect(questions()).toHaveLength(3);
    await click(resources);
    await click(byText("Clear filter"));
    expect(questions()).toHaveLength(3);
    expect(document.body.textContent).not.toContain("Clear filter");
  });

  it("searches question and answer text and shows the empty state", async () => {
    await render();
    const search = document.getElementById("help-search") as HTMLInputElement;
    await type(search, "forgot");
    expect(questions()).toHaveLength(1);
    expect(document.body.textContent).toContain("Results for “forgot”");
    await type(search, "zzz");
    expect(document.body.textContent).toContain("No answers found");
  });

  it("toggles answers with aria-expanded", async () => {
    await render();
    const q = byText(/reset my password/);
    expect(q.getAttribute("aria-expanded")).toBe("false");
    await click(q);
    expect(q.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(q.getAttribute("aria-controls")!)!.textContent).toBe("Use Forgot password.");
  });

  it("shows a retryable error when FAQs fail, without hiding tickets", async () => {
    faqMock.mockRejectedValueOnce(new Error("boom"));
    await render();
    expect(document.body.textContent).toContain("We couldn’t load help articles.");
    expect(byText("Open (2)")).toBeTruthy();
    await click(byText("Try again"));
    await flush();
    expect(questions()).toHaveLength(3);
  });

  it("keeps a category matching no topic visible under General", async () => {
    faqMock.mockResolvedValueOnce({
      success: true,
      data: [
        ...categories,
        {
          id: 3,
          name: "Billing",
          description: "",
          order: 3,
          items: [{ id: 31, category_id: 3, question: "Can I get an invoice?", answer: "Yes.", order: 1 }],
        },
      ],
    });
    await render();
    expect(questions()).toHaveLength(4);
    const q = byText(/Can I get an invoice\?/);
    expect(q.textContent).toContain("General");
  });
});

describe("HelpPage tickets", () => {
  it("counts tabs from real data and shows resolved empty copy", async () => {
    listMock.mockResolvedValue([ticket(1, "open")]);
    await render();
    expect(byText("Open (1)").getAttribute("aria-selected")).toBe("true");
    expect(document.body.textContent).toContain("#SS-1041");
    await click(byText("Resolved (0)"));
    expect(document.body.textContent).toContain("No resolved requests");
  });

  it("shows open empty copy with no tickets", async () => {
    listMock.mockResolvedValue([]);
    await render();
    expect(document.body.textContent).toContain("No open requests");
  });

  it("opens a thread and disables replies when resolved", async () => {
    getMock.mockResolvedValue({
      ...ticket(3, "resolved"),
      messages: [
        {
          id: 9,
          author_type: "student",
          body: "It broke",
          has_attachment: true,
          attachment_name: "shot.png",
          created_at: new Date().toISOString(),
        },
      ],
    });
    await render();
    await click(byText(/Resolved \(1\)/));
    await click(byText(/Subject 3/));
    await flush();
    const link = byText("shot.png", "a") as HTMLAnchorElement;
    expect(link.href).toBe("http://api/t/3/m/9");
    const reply = document.getElementById("tt-reply") as HTMLTextAreaElement;
    expect(reply.disabled).toBe(true);
    expect(document.body.textContent).toContain("replies are closed");
  });
});

describe("Ticket thread replies", () => {
  const msg = (id: number, author: string, body: string) => ({
    id,
    author_type: author,
    body,
    has_attachment: false,
    created_at: new Date().toISOString(),
  });
  const detail = (status: string, messages: unknown[]) => ({ ...ticket(1, status), messages });

  async function openThread() {
    await render();
    await click(byText(/Subject 1/));
    await flush();
  }

  async function sendReply(text: string) {
    await type(document.getElementById("tt-reply") as HTMLTextAreaElement, text);
    await click(byText("Send reply"));
    await flush();
  }

  it("refetches after a reply that returns only an id and shows the new message", async () => {
    getMock
      .mockResolvedValueOnce(detail("open", [msg(1, "student", "First message here")]))
      .mockResolvedValueOnce(detail("open", [msg(1, "student", "First message here"), msg(2, "student", "Any update?")]));
    replyMock.mockResolvedValue({ id: 2 });
    await openThread();
    listMock.mockClear();
    await sendReply("Any update?");
    expect(replyMock).toHaveBeenCalledWith(1, "Any update?");
    expect(getMock).toHaveBeenCalledTimes(2);
    expect(document.querySelector('ol[aria-label="Conversation"]')!.textContent).toContain("Any update?");
    expect((document.getElementById("tt-reply") as HTMLTextAreaElement).value).toBe("");
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it("on 409 shows the resolved message, refetches and disables the reply box", async () => {
    getMock
      .mockResolvedValueOnce(detail("open", [msg(1, "student", "First message here")]))
      .mockResolvedValueOnce(detail("resolved", [msg(1, "student", "First message here")]));
    replyMock.mockRejectedValue(Object.assign(new Error("Ticket is resolved"), { status: 409 }));
    await openThread();
    await sendReply("Hello?");
    expect(document.querySelector('[role="alert"]')!.textContent).toMatch(/resolved, so it can’t take new replies/);
    expect(getMock).toHaveBeenCalledTimes(2);
    expect((document.getElementById("tt-reply") as HTMLTextAreaElement).disabled).toBe(true);
  });

  it("keeps the typed text when the reply fails to send", async () => {
    getMock.mockResolvedValue(detail("open", [msg(1, "student", "First message here")]));
    replyMock.mockRejectedValue(Object.assign(new Error("Internal error"), { status: 500 }));
    await openThread();
    await sendReply("Please help");
    expect(document.body.textContent).toContain("We couldn’t send your reply. Please try again.");
    expect(document.body.textContent).not.toContain("Internal error");
    expect((document.getElementById("tt-reply") as HTMLTextAreaElement).value).toBe("Please help");
  });

  it("reports a failed refresh after a sent reply as sent, not as a send failure", async () => {
    getMock
      .mockResolvedValueOnce(detail("open", [msg(1, "student", "First message here")]))
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(detail("open", [msg(1, "student", "First message here"), msg(2, "student", "Second")]));
    replyMock.mockResolvedValue({ id: 2 });
    await openThread();
    listMock.mockClear();
    await sendReply("Second");
    expect(document.body.textContent).toContain("Reply sent, but we couldn’t refresh the conversation.");
    expect(document.body.textContent).not.toContain("couldn’t send your reply");
    expect((document.getElementById("tt-reply") as HTMLTextAreaElement).value).toBe("");
    expect(listMock).toHaveBeenCalledTimes(1);
    await click(byText("Refresh"));
    await flush();
    expect(document.body.textContent).not.toContain("Reply sent, but");
    expect(document.querySelector('ol[aria-label="Conversation"]')!.textContent).toContain("Second");
  });
});

describe("New ticket drawer", () => {
  it("Report a problem pre-selects Study resources and Escape closes, restoring focus", async () => {
    await render();
    const opener = byText("Report a problem");
    opener.focus();
    await click(opener);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect((document.getElementById("tk-topic") as HTMLSelectElement).value).toBe("resources");
    expect(document.activeElement?.id).toBe("tk-subject");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("enables submit only when valid, submits once, toasts and refreshes", async () => {
    let resolveCreate: (v: unknown) => void = () => {};
    createMock.mockImplementation(() => new Promise((r) => (resolveCreate = r)));
    await render();
    await click(byText("Create a ticket"));
    const submit = byText("Send ticket") as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    await type(document.getElementById("tk-topic") as HTMLSelectElement, "account");
    await type(document.getElementById("tk-subject") as HTMLInputElement, "Hell");
    await type(document.getElementById("tk-message") as HTMLTextAreaElement, "0123456789");
    expect(submit.disabled).toBe(true);
    expect(document.body.textContent).toContain("10/1000");
    await type(document.getElementById("tk-subject") as HTMLInputElement, "Hello");
    expect(submit.disabled).toBe(false);

    // Two submits in one act: no re-render in between, so `disabled` can't help;
    // only the in-flight guard stops the second create.
    const form = submit.closest("form")!;
    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith({
      topic: "account",
      subject: "Hello",
      message: "0123456789",
      attachment: undefined,
    });
    expect((byText("Sending…") as HTMLButtonElement).disabled).toBe(true);

    listMock.mockClear();
    await act(async () => resolveCreate({ ...ticket(7, "open"), messages: [] }));
    await flush();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.body.textContent).toContain("Ticket SS-1047 created");
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it("shows a friendly message on 429 and keeps the form open", async () => {
    createMock.mockRejectedValue(Object.assign(new Error("Too many tickets, try again later"), { status: 429 }));
    await render();
    await click(byText("Create a ticket"));
    await type(document.getElementById("tk-topic") as HTMLSelectElement, "mock");
    await type(document.getElementById("tk-subject") as HTMLInputElement, "Timer froze");
    await type(document.getElementById("tk-message") as HTMLTextAreaElement, "The timer stopped at 10:00");
    await click(byText("Send ticket"));
    await flush();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.body.textContent).toContain("in the last hour");
    expect((byText("Send ticket") as HTMLButtonElement).disabled).toBe(false);
  });

  it("counts emoji as one character each, like the server", async () => {
    await render();
    await click(byText("Create a ticket"));
    const submit = byText("Send ticket") as HTMLButtonElement;
    await type(document.getElementById("tk-topic") as HTMLSelectElement, "account");
    await type(document.getElementById("tk-subject") as HTMLInputElement, "😀😀😀");
    await type(document.getElementById("tk-message") as HTMLTextAreaElement, "😀".repeat(10));
    expect(document.body.textContent).toContain("10/1000");
    expect(document.body.textContent).toContain("At least 5 characters");
    expect(submit.disabled).toBe(true);
    await type(document.getElementById("tk-subject") as HTMLInputElement, "😀😀😀😀😀");
    expect(submit.disabled).toBe(false);
  });

  it("rejects a wrong file type before upload", async () => {
    await render();
    await click(byText("Create a ticket"));
    const input = document.getElementById("tk-file") as HTMLInputElement;
    const file = new File(["x"], "virus.exe", { type: "application/octet-stream" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(document.body.textContent).toContain("Only PNG, JPG or PDF files can be attached.");
  });
});
