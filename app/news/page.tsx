import type { Metadata } from "next";
import NewsPage from "@/components/news/NewsPage";
import { loadNews } from "@/components/news/loadNews";

export const revalidate = 300;

type Props = { searchParams: Promise<{ tag?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { tag } = await searchParams;
  // Tag views are filtered copies of this list: followable, not indexed.
  return tag ? { title: `News tagged #${tag}`, robots: { index: false, follow: true } } : {};
}

export default async function NewsRoutePage({ searchParams }: Props) {
  const { tag } = await searchParams;
  // The list shows excerpts only, so full bodies stay out of the page payload.
  const news = (await loadNews()).map((item) => ({ ...item, content: "" }));
  return <NewsPage initialNews={news} tag={tag} />;
}
