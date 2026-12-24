import VerifiedBadge from "@/components/ui/VerifiedBadge";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import RichText from "@/components/RichText";
import {
  breadcrumbJsonLd,
  resourceJsonLd,
} from "@/components/studyResources/resourceJsonLd";
import { isVideoStudyResourceType } from "@/services/studyResourcesApi";
import { formatDuration } from "@/components/studyResources/videoFormat";
import { loadResource } from "./data";

// Segment configs must stay literal values for the compiler to read them.
export const revalidate = 300;

type Props = { params: Promise<{ category: string; slug: string }> };

const plain = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const loaded = await loadResource(category, slug);
  if (!loaded) return { title: "Resource not found", robots: { index: false } };

  const { resource, category: cat, path } = loaded;
  const facts = [resource.level, resource.faculty, resource.subject, resource.board]
    .filter(Boolean)
    .join(" · ");
  const body = plain(resource.description || "");
  const description = (
    body || `${cat.label}: ${resource.title}${facts ? ` — ${facts}` : ""}.`
  ).slice(0, 160);

  return {
    title: `${resource.title} — ${cat.label}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: resource.title,
      description,
      url: path,
      type: isVideoStudyResourceType(resource.resource_type) ? "video.other" : "article",
    },
    twitter: { card: "summary_large_image", title: resource.title, description },
  };
}

export default async function StudyResourceDetailPage({ params }: Props) {
  const { category, slug } = await params;
  const loaded = await loadResource(category, slug);
  if (!loaded) notFound();

  const { resource, category: cat, path } = loaded;
  // A renamed resource keeps its id, so an old title slug redirects to the
  // current URL instead of becoming a duplicate page.
  if (path !== `/study-resources/${category}/${slug}`) permanentRedirect(path);

  const isVideo = isVideoStudyResourceType(resource.resource_type);
  const facts: [string, string | number | undefined][] = [
    ["Level", resource.level],
    ["Faculty", resource.faculty],
    ["Subject", resource.subject],
    ["Board / University", resource.board],
    ["Language", resource.language],
    ["Exam year", resource.year],
    ["Exam type", resource.exam_type],
    ["Difficulty", resource.difficulty],
    ["Academic year", resource.academic_year],
    ["Pages", resource.pages || undefined],
    ["Exam time", resource.exam_minutes ? `${resource.exam_minutes} min` : undefined],
    ["Length", isVideo && resource.duration_seconds ? formatDuration(resource.duration_seconds) : undefined],
  ];
  const shown = facts.filter(([, v]) => v !== undefined && v !== "");

  return (
    <main className="mx-auto w-full max-w-350 px-4 sm:px-6 min-[1400px]:px-0 py-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: cat.label, path: cat.href },
            { name: resource.title, path },
          ]),
          resourceJsonLd(resource, path, isVideo),
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#5B6178]">
        <ol className="m-0 flex flex-wrap items-center gap-1.5 p-0 list-none">
          <li><Link href="/study-resources" className="hover:underline">Study Resources</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={cat.href} className="hover:underline">{cat.label}</Link></li>
        </ol>
      </nav>

      <article className="rounded-2xl border border-[#E4E7F2] bg-white p-6 md:p-8">
        <p className="m-0 text-xs font-semibold uppercase tracking-wide text-[#2433F5]">{cat.label}</p>
        <h1 className="mt-2 mb-3 text-3xl font-bold leading-tight text-[#0B1035] md:text-4xl">
          {resource.title}
        </h1>
        <p className="m-0 text-sm text-[#5B6178]">
          Shared by {resource.uploader || "Studsphere"}<VerifiedBadge userId={resource.uploaded_by} />
          {resource.rating && resource.reviews
            ? ` · ${resource.rating.toFixed(1)} out of 5 from ${resource.reviews} rating${resource.reviews === 1 ? "" : "s"}`
            : ""}
        </p>

        {resource.description && (
          <div className="mt-6 text-[#2E3450]">
            {isVideo ? (
              <RichText html={resource.description} variant="sm" />
            ) : (
              <p className="m-0 leading-relaxed">{resource.description}</p>
            )}
          </div>
        )}

        {shown.length > 0 && (
          <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(([label, value]) => (
              <div key={label} className="flex flex-col">
                <dt className="text-xs text-[#5B6178]">{label}</dt>
                <dd className="m-0 text-sm font-semibold text-[#0B1035]">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`${cat.href}?q=${encodeURIComponent(resource.title)}`}
            className="inline-flex h-11 items-center rounded-[10px] bg-[#2433F5] px-5 text-sm font-semibold text-white hover:bg-[#1a27d4]"
          >
            {isVideo ? "Watch this lecture" : "Preview or download"}
          </Link>
          <Link
            href={cat.href}
            className="inline-flex h-11 items-center rounded-[10px] border border-[#CDD2E4] px-5 text-sm font-semibold text-[#0B1035] hover:bg-[#F6F7FB]"
          >
            More {cat.label.toLowerCase()}
          </Link>
        </div>
      </article>
    </main>
  );
}
