import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Campus Forum — Student Questions & Discussions",
  description: "Ask questions, share experiences and get advice from students about colleges, exams and careers in Nepal.",
  alternates: { canonical: "/campus-forum" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
