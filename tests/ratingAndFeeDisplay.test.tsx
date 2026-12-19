/**
 * @jest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";

// The shared college card lives in a page-sized module: mock everything it
// imports that would otherwise need a router, a server or a query client.
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}));
jest.mock("@/services/api", () => ({
  getImageUrl: (url: string) => url,
  apiService: {},
}));
jest.mock("sonner", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));
jest.mock("@/components/find-college/ClaimCollegeModal", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/services/collegeAdApi", () => ({
  useTrendingCollegeAds: () => ({ data: [] }),
  useCollegeAdCardSettings: () => ({ data: null }),
}));
jest.mock("@/components/find-college/ads/TrendingCollegesAd", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/find-college/ads/ByTypeAd", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/find-college/ads/RatingAd", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/find-college/ads/RecommendationFeedback", () => ({
  __esModule: true,
  default: () => null,
}));

import { ProgramCard } from "@/components/find-college/CollegeGrid";
import CourseCard from "@/components/course-finder/CourseCard";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const mounted: { root: Root; container: HTMLElement }[] = [];

async function render(element: React.ReactElement): Promise<HTMLElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push({ root, container });
  await act(async () => {
    root.render(element);
  });
  return container;
}

afterEach(async () => {
  await act(async () => {
    for (const { root } of mounted) root.unmount();
  });
  for (const { container } of mounted) container.remove();
  mounted.length = 0;
});

function collegeCard(reviews: number) {
  return (
    <ProgramCard
      college={
        {
          id: 1,
          name: "Test College",
          rating: 4.5,
          reviews,
          location: "Kathmandu",
          type: "College",
        } as React.ComponentProps<typeof ProgramCard>["college"]
      }
      isVerified={false}
      isSaved={false}
      isSelected={false}
      isQuickInquiryMode={false}
      onNavigate={() => {}}
      onToggleSaved={() => {}}
      onToggleSelection={() => {}}
      onClaim={() => {}}
      onSingleInquiry={() => {}}
    />
  );
}

describe("college card rating", () => {
  it("shows no stars until the college has reviews", async () => {
    const container = await render(collegeCard(0));

    expect(container.querySelector("svg.lucide-star")).toBeNull();
    expect(container.textContent).not.toContain("4.5");
  });

  it("shows the stars and the rating once there are reviews", async () => {
    const container = await render(collegeCard(3));

    expect(container.querySelector("svg.lucide-star")).not.toBeNull();
    expect(container.textContent).toContain("4.5");
  });
});

describe("course card fee", () => {
  it("says the fee is not listed when the course has none", async () => {
    const container = await render(
      <CourseCard course={{ id: 1, title: "BSc CSIT" }} onDetails={() => {}} onViewColleges={() => {}} />,
    );

    expect(container.textContent).toContain("Fee not listed");
  });

  it("shows the fee when the course has one", async () => {
    const container = await render(
      <CourseCard
        course={{ id: 1, title: "BSc CSIT", estFee: "NPR 300,000 - NPR 1,200,000" }}
        onDetails={() => {}}
        onViewColleges={() => {}}
      />,
    );

    expect(container.textContent).toContain("NPR 300,000 - NPR 1,200,000");
    expect(container.textContent).not.toContain("Fee not listed");
  });
});
