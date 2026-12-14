import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scholarship Recommender — Scholarships You Qualify For",
  description: "Tell us about your grades, level and needs and see the scholarships in Nepal you are most likely to qualify for.",
  alternates: { canonical: "/scholarship-recommender" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
