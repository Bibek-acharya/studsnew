/**
 * @jest-environment jsdom
 */
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ComposerTypeAndTags, PostTagChips, PostTypeBadge } from "./PostMeta";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let box: HTMLDivElement;
beforeEach(() => { box = document.createElement("div"); document.body.appendChild(box); root = createRoot(box); });
afterEach(() => { act(() => root.unmount()); box.remove(); });
const show = (node: React.ReactNode) => act(async () => { root.render(node); });

describe("PostTypeBadge", () => {
  it("shows a known type", async () => {
    await show(<PostTypeBadge type="Question" />);
    expect(box.textContent).toBe("Question");
  });
  it("shows nothing for a missing or unknown type", async () => {
    await show(<><PostTypeBadge type={undefined} /><PostTypeBadge type="Weird" /></>);
    expect(box.textContent).toBe("");
  });
});

describe("PostTagChips", () => {
  it("renders each tag and reports a click", async () => {
    const onTag = jest.fn();
    await show(<PostTagChips tags={["neb", "chem"]} onTag={onTag} />);
    expect(box.textContent).toBe("#neb#chem");
    await act(async () => { (box.querySelectorAll("button")[1] as HTMLButtonElement).click(); });
    expect(onTag).toHaveBeenCalledWith("chem");
  });
  it("renders nothing without tags", async () => {
    await show(<PostTagChips tags={undefined} onTag={() => {}} />);
    expect(box.innerHTML).toBe("");
    await show(<PostTagChips tags={[]} onTag={() => {}} />);
    expect(box.innerHTML).toBe("");
  });
});

describe("ComposerTypeAndTags", () => {
  function Harness({ spy }: { spy: (v: { type: string; tags: string }) => void }) {
    const [type, setType] = useState("Discussion");
    const [tags, setTags] = useState("");
    spy({ type, tags });
    return <ComposerTypeAndTags type={type} onType={setType} tags={tags} onTags={setTags} />;
  }
  it("picks a type and edits tags", async () => {
    const spy = jest.fn();
    await show(<Harness spy={spy} />);
    const radios = Array.from(box.querySelectorAll('[role="radio"]'));
    expect(radios.map((r) => r.textContent)).toEqual(["Discussion", "Question", "Tip", "Resource"]);
    expect(radios[0].getAttribute("aria-checked")).toBe("true");
    await act(async () => { (radios[2] as HTMLButtonElement).click(); });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ type: "Tip" }));
    const input = box.querySelector("input") as HTMLInputElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "neb, chem");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ tags: "neb, chem" }));
  });
  it("warns about more than five tags", async () => {
    await show(<ComposerTypeAndTags type="Discussion" onType={() => {}} tags="a,b,c,d,e,f" onTags={() => {}} />);
    expect(box.textContent).toContain("Up to 5 tags");
  });
});
