import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Institution Plans & Pricing",
  description: "Compare Studsphere plans for colleges and universities and choose how you want to reach prospective students.",
  alternates: { canonical: "/institution-zone/pricing" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
