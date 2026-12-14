import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "College Map — Find Colleges Near You",
  description: "Explore colleges across Nepal on an interactive map and see what is close to you.",
  alternates: { canonical: "/map" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
