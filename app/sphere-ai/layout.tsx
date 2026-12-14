import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sphere AI — Your Education Assistant",
  description: "Ask Sphere AI about colleges, courses, scholarships and admissions in Nepal and get answers in seconds.",
  alternates: { canonical: "/sphere-ai" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
