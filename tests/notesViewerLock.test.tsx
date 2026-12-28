/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import NotesViewerDialog from "@/components/studyResources/notes/NotesViewerDialog";
import type { StudyResource } from "@/services/studyResourcesApi";

jest.mock("next/dynamic", () => () => () => null);

const unlock = jest.fn();
jest.mock("@/services/coinsApi", () => ({
  ...jest.requireActual("@/services/coinsApi"),
  coinsApi: {
    getBalance: () => Promise.resolve({ total_available: 5 }),
    unlock: (input: unknown) => unlock(input),
  },
}));
jest.mock("@/services/studyResourcesApi", () => ({
  fetchStudyResourceFullDocument: () => Promise.resolve(null),
  fetchStudyResourcePreview: () => Promise.resolve({ status: "unavailable", message: "none" }),
  isVideoStudyResourceType: () => false,
}));

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const click = async (el: Element) => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    for (let i = 0; i < 6; i += 1) await Promise.resolve();
  });
};
const button = (label: string) =>
  Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === label)!;

test("pages past the third are locked, and a short balance opens the coins pop-up", async () => {
  unlock.mockResolvedValue({
    status: "insufficient",
    data: { required: 20, available: 5, shortfall: 15, ways_to_earn: [{ code: "UPLOAD", label: "Upload a study resource", potential: 40 }] },
  });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <NotesViewerDialog
        resource={{ id: 1, title: "Notes", file_name: "a.pdf", resource_type: "Study Notes", pages: 6 } as StudyResource}
        access={{ state: "insufficient", price: 20, balance: 5, gap: 15, starterLeft: 0, starterTotal: null, busy: false }}
        signedIn
        bookmarked={false}
        onToggleBookmark={() => {}}
        onPrimaryAction={() => {}}
        onSignIn={() => {}}
        onOpenReviews={() => {}}
        onClose={() => {}}
      />,
    );
    for (let i = 0; i < 6; i += 1) await Promise.resolve();
  });

  expect(document.querySelectorAll('nav[aria-label="Pages"] button')).toHaveLength(6);
  expect(document.querySelector('[aria-label="Page 3"]')).not.toBeNull();
  await click(document.querySelector('[aria-label="Page 4, locked"]')!);
  expect(document.body.textContent).toContain("Page 4 is locked");
  expect(document.body.textContent).toContain("You need 15 more coins");

  await click(button("Unlock · 20 coins"));
  expect(document.body.textContent).toContain("Unlock this document?");
  expect(unlock).not.toHaveBeenCalled();
  await click(button("Not now"));
  expect(unlock).not.toHaveBeenCalled();

  await click(button("Unlock · 20 coins"));
  await click(button("Confirm unlock"));
  expect(unlock).toHaveBeenCalledTimes(1);
  expect(document.body.textContent).toContain("Coins on StudSphere");
  expect(document.body.textContent).toContain("Upload a study resource");
  act(() => root.unmount());
});
