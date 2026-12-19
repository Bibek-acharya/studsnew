/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import ConversationList from "./ConversationList";
import MessageInput from "./MessageInput";
import type { Conversation } from "@/services/message.api";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const conv = (over: Partial<Conversation>): Conversation => ({
  id: 1, student_id: 1, institution_id: 2, student_name: "Jagdish", institution_name: "Himalayan College",
  last_message_preview: "Hello", last_message_at: "2026-12-18T10:00:00Z", unread_count: 0, participants: [], ...over,
});
const list = [
  conv({ id: 1 }),
  conv({ id: 2, institution_name: "Everest School", last_message_preview: "Fees are NPR 5 lakh", unread_count: 3 }),
];

let root: Root;
let box: HTMLDivElement;
beforeEach(() => { box = document.createElement("div"); document.body.appendChild(box); root = createRoot(box); });
afterEach(() => { act(() => root.unmount()); box.remove(); });

const render = (ui: React.ReactElement) => act(async () => { root.render(ui); });
const tab = (label: string) => Array.from(box.querySelectorAll('[role="tab"]')).find((t) => t.textContent === label) as HTMLElement;
const type = (el: HTMLInputElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
});

describe("ConversationList", () => {
  const mount = (onSelect = jest.fn()) =>
    render(<ConversationList userRole="student" selectedId={null} onSelect={onSelect} conversations={list} />);

  it("lists conversations and filters to unread", async () => {
    await mount();
    expect(box.textContent).toContain("Himalayan College");
    expect(box.textContent).toContain("Everest School");
    await act(async () => { tab("Unread · 1").click(); });
    expect(box.textContent).not.toContain("Himalayan College");
    expect(box.textContent).toContain("Everest School");
  });

  it("searches names and message previews and explains an empty result", async () => {
    await mount();
    await type(box.querySelector("input")!, "lakh");
    expect(box.textContent).not.toContain("Himalayan College");
    expect(box.textContent).toContain("Everest School");
    await type(box.querySelector("input")!, "zzz");
    expect(box.textContent).toContain("No conversations match “zzz”");
  });

  it("selects a conversation on click", async () => {
    const onSelect = jest.fn();
    await mount(onSelect);
    await act(async () => { (box.querySelectorAll('button[aria-current], div[role="list"] button')[1] as HTMLElement).click(); });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
  });
});

describe("MessageInput quick replies", () => {
  it("fills the box from a suggestion and hides them once there is text", async () => {
    await render(
      <MessageInput onSend={jest.fn()} onTypingStart={jest.fn()} onTypingStop={jest.fn()} onUpload={jest.fn()} suggestions={["What are the fees?"]} />,
    );
    const chip = Array.from(box.querySelectorAll("button")).find((b) => b.textContent === "What are the fees?")!;
    await act(async () => { chip.click(); });
    expect((box.querySelector("textarea") as HTMLTextAreaElement).value).toBe("What are the fees?");
    expect(Array.from(box.querySelectorAll("button")).some((b) => b.textContent === "What are the fees?")).toBe(false);
  });
});
