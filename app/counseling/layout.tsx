import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book Free Career Counselling",
  description: "Talk to an admissions counsellor about courses, colleges and scholarships in Nepal and book a session online.",
  alternates: { canonical: "/counseling" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
