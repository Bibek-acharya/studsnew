import type { Metadata } from "next";
import { fetchPublicRecord, pickText } from "@/lib/seo/publicFetch";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return { title: "Campus Forum" };
  const record = await fetchPublicRecord(`/api/v1/forum/posts/${id}`);
  const name = pickText(record, ["title"], 90);
  if (!name) return { title: "Campus Forum" };
  const description =
    pickText(record, ["content", "body"]) || `${name} — a discussion on the Studsphere campus forum.`;
  const path = `/campus-forum/${id}`;
  return {
    title: name,
    description,
    alternates: { canonical: path },
    openGraph: { title: name, description, url: path, type: "article" },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
