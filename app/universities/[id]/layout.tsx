import type { Metadata } from "next";
import { fetchUniversity } from "./data";

const TITLE = "University Details";
const DESCRIPTION =
  "View university details including programs, admission criteria, campuses, and contact information. Compare universities in Nepal and abroad.";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const university = await fetchUniversity((await params).id);
  const title = university?.name ? `${university.name}: Colleges, Courses and Admission` : TITLE;
  const description = university?.name
    ? `Programs, affiliated colleges and admissions for ${university.name}.`
    : DESCRIPTION;
  return {
    title,
    description,
    alternates: { canonical: "./" },
    openGraph: {
      title: `${title} | Studsphere`,
      description,
      type: "website",
    },
  };
}

export default function UniversityDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
