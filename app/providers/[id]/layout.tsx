import type { Metadata } from "next";
import { fetchPublicRecord, pickText } from "@/lib/seo/publicFetch";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return { title: "Scholarship provider" };
  const record = await fetchPublicRecord(`/api/v1/public/providers/${id}`);
  const name = pickText(record, ["provider_name"], 90);
  if (!name) return { title: "Scholarship provider" };
  const description =
    pickText(record, ["about_text", "mission"]) || `${name} on Studsphere: scholarships offered, mission and how to apply.`;
  const path = `/providers/${id}`;
  return {
    title: `${name} — Scholarship Provider`,
    description,
    alternates: { canonical: path },
    openGraph: { title: name, description, url: path, type: "website" },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
