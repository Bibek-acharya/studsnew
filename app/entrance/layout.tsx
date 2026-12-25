import type { Metadata } from "next";
import { hasNoEntrances } from "@/lib/seo/emptyLists";

const TITLE = "Entrance Exams";
const DESCRIPTION =
  "Find entrance exam information for colleges in Nepal, including syllabus, exam dates, eligibility, and preparation tips for management, science, and more.";

const base: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "./" },
  openGraph: {
    title: `${TITLE} | Studsphere`,
    description: DESCRIPTION,
    type: "website",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return (await hasNoEntrances()) ? { ...base, robots: { index: false, follow: true } } : base;
}

export default function EntranceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
