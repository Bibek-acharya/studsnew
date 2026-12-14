import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Institution Zone — List Your College on Studsphere",
  description: "Reach students across Nepal: publish your programs, run admissions and entrance exams, and manage inquiries in one place.",
  alternates: { canonical: "/institution-zone" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
