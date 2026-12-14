import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "For Scholarship Providers — Reach Eligible Students",
  description: "Publish scholarships, review applications and award students through Studsphere's provider tools.",
  alternates: { canonical: "/scholarship-provider" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
