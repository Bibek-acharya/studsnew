import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Volunteer & Internship Opportunities in Nepal",
  description: "Browse paid and unpaid volunteering and internship opportunities and apply directly.",
  alternates: { canonical: "/volunteer" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
