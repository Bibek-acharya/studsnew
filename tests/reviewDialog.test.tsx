/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import ReviewDialog from "@/components/studyResources/reviews/ReviewDialog";
import { reviewsApi } from "@/services/reviewsApi";

jest.mock("@/components/ui/VerifiedBadge", () => () => null);
jest.mock("@/services/reviewsApi", () => ({
  NEGATIVE_TAGS: [],
  POSITIVE_TAGS: [],
  REVIEW_MAX_CHARS: 500,
  reviewsApi: { list: jest.fn() },
}));

async function open(count: number, signedIn: boolean): Promise<string> {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  (reviewsApi.list as jest.Mock).mockResolvedValue({
    summary: { average: 4, count, distribution: [0, count, 0, 0, 0] },
    reviews: [],
    mine: null,
    tags: { positive: [], negative: [] },
  });
  document.body.innerHTML = "<div></div>";
  await act(async () => {
    createRoot(document.body.firstElementChild!).render(
      <ReviewDialog open onClose={() => {}} target="study-resources" id={1} title="Unit 2"
        noun="resource" signedIn={signedIn} onChanged={() => {}} />,
    );
  });
  return document.body.textContent ?? "";
}

test("an unrated item opens on the stars, with sign-in for a visitor", async () => {
  const text = await open(0, false);
  expect(text).toContain("Rate this resource");
  expect(text).toContain("Sign in to submit your rating");
  expect(text).not.toContain("Submit rating");
});

test("a signed-in student gets submit instead of sign-in", async () => {
  const text = await open(0, true);
  expect(text).toContain("Submit rating");
  expect(text).not.toContain("Sign in to submit");
});

test("a rated item opens on the summary", async () => {
  const text = await open(3, true);
  expect(text).toContain("Ratings and reviews");
  expect(text).toContain("Used this too? Add your rating");
});
