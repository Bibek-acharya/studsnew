import type { Metadata } from "next";
import { fetchPublicRecord, pickText } from "@/lib/seo/publicFetch";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const record = await fetchPublicRecord(`/api/v1/public/volunteers/${encodeURIComponent(slug)}`);
  const name = pickText(record, ["title"], 90);
  if (!name) return { title: "Volunteer opportunity" };
  const description =
    pickText(record, ["description", "summary"]) || `${name}: a volunteering opportunity on Studsphere. See the details and apply.`;
  const path = `/volunteer/${slug}`;
  return {
    title: `${name} — Volunteer Opportunity`,
    description,
    alternates: { canonical: path },
    openGraph: { title: name, description, url: path, type: "article" },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
