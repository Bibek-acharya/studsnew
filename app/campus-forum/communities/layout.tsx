import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Campus Forum Communities",
  description: "Join communities for your college, course or interest and follow the conversations that matter to you.",
  alternates: { canonical: "/campus-forum/communities" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
