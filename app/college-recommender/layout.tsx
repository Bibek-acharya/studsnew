import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "College Recommender — Find Colleges That Fit You",
  description: "Answer a few questions about your results, budget and interests and get a ranked list of colleges in Nepal that suit you.",
  alternates: { canonical: "/college-recommender" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
