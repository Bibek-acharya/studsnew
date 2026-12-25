import { entityId, entityPath, queryString } from "@/lib/seo/entityPath";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbList } from "@/components/seo/helpers";
import { metaDescription } from "@/lib/seo/text";
import RelatedColleges, { fetchColleges } from "@/components/seo/RelatedColleges";
import CollegeDetailsView from "./CollegeDetailsView";

/**
 * Server component: fetches the college/institution on the server (same URLs
 * the client useCollegeData hook uses) with ISR revalidation, then renders the
 * existing client detail component with the data as a prop.
 */
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface CollegeLike {
  institution_name?: string;
  name?: string;
  about?: string;
  description?: string;
  banner_url?: string | null;
  logo_url?: string | null;
  district?: string | null;
  location?: string | null;
  website_url?: string | null;
  website?: string | null;
  [key: string]: unknown;
}

async function fetchCollege(idStr: string): Promise<CollegeLike | null> {
  const numericId = Number(idStr.replace("inst_", ""));
  if (!numericId) return null;
  const fetchJson = async (path: string): Promise<CollegeLike | null> => {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        next: { revalidate: 300 },
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: CollegeLike } | null;
      return json?.data ?? null;
    } catch {
      return null;
    }
  };
  // Same precedence as useCollegeData: institution first, plain college fallback.
  return (
    (await fetchJson(`/api/v1/institutions/public/${numericId}`)) ??
    (await fetchJson(`/api/v1/colleges/${numericId}`))
  );
}

// An institution reached by its bare number belongs at its `inst_` address.
function collegePath(id: string, college: CollegeLike): string {
  const address = college.institution_name ? `inst_${id.replace("inst_", "")}` : id;
  return entityPath("/find-college", address, college.institution_name || college.name);
}

function toPlainText(html: string): string {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Build a schema.org CollegeOrUniversity from only the fields the API
// actually returned. Properties with no data are omitted entirely — never
// fabricated.
function buildEducationalOrganizationSchema(
  college: CollegeLike,
  pageUrl: string,
): Record<string, unknown> {
  const name =
    college.institution_name || college.name || "";
  const about =
    toPlainText(
      (college.institution_name ? college.about : college.description) || "",
    ) || undefined;

  const logo = absoluteUrl(college.logo_url || undefined);
  const rawWebsite =
    college.website_url || college.website || undefined;
  const website =
    typeof rawWebsite === "string" && rawWebsite.startsWith("http")
      ? rawWebsite
      : rawWebsite
        ? `https://${rawWebsite}`
        : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    ...(college.district || college.location
      ? { address: { "@type": "PostalAddress", addressLocality: college.district || college.location, addressCountry: "NP" } }
      : {}),
    ...(college.contact_phone ? { telephone: college.contact_phone } : {}),
    ...(college.contact_email ? { email: college.contact_email } : {}),
    ...(name ? { name } : {}),
    ...(pageUrl ? { url: pageUrl } : {}),
    ...(logo ? { logo } : {}),
    ...(about ? { description: about } : {}),
    ...(website ? { sameAs: [website] } : {}),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = entityId((await params).id);
  const college = await fetchCollege(id);
  const isInstitution = !!college?.institution_name;
  const name =
    (isInstitution ? college?.institution_name : college?.name) || "";
  const rawBody = isInstitution ? college?.about : college?.description;
  const body = toPlainText(rawBody || "");

  // The layout template appends "| Studsphere". 2083 is the current admission year (BS).
  const title = { absolute: `${name ? `${name} Fees, Courses and Admission 2083` : "College Details"} | Studsphere` };
  const description = metaDescription(
    body,
    `${name || "College"} in Nepal: courses, fees, admission status and scholarships on Studsphere.`,
  );

  const rawImage: string | null =
    [college?.banner_url, college?.logo_url].find(
      (u) => typeof u === "string" && u.length > 0,
    ) || null;
  const image = rawImage
    ? rawImage.startsWith("http")
      ? rawImage
      : `${API_BASE}${rawImage}`
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: college ? collegePath(id, college) : "./" },
    openGraph: {
      title: title.absolute,
      description,
      type: "website",
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function FindCollegeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const segment = (await params).id;
  const id = entityId(segment);
  const college = await fetchCollege(id);
  if (!college) notFound();

  const path = collegePath(id, college);
  if (path !== `/find-college/${segment}`) permanentRedirect(path + queryString(await searchParams));

  const pageUrl = absoluteUrl(path) ?? "";
  const orgSchema = buildEducationalOrganizationSchema(college, pageUrl);

  const district = String(college.district || "");
  const similar = district
    ? (await fetchColleges(`limit=7&location=${encodeURIComponent(district)}`))
        .filter((c) => c.id !== Number(college.id))
        .slice(0, 6)
    : [];

  // Only the questions the college has published, which the FAQ tab renders.
  const faqs = (Array.isArray(college.faqs_data) ? college.faqs_data : []).filter(
    (f: { question?: string; answer?: string }) => f?.question && f?.answer,
  );

  return (
    <>
      <JsonLd data={orgSchema} />
      {faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f: { question: string; answer: string }) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }}
        />
      )}
      <JsonLd
        data={breadcrumbList([
          { name: "Home", url: absoluteUrl("/") },
          { name: "Colleges", url: absoluteUrl("/find-college") },
          { name: college.institution_name || college.name || "College", url: pageUrl },
        ])}
      />
      <CollegeDetailsView id={id} initialCollege={college} />
      <RelatedColleges title={`Similar colleges in ${district}`} colleges={similar} />
    </>
  );
}
