import { entityId, entityPath, queryString } from "@/lib/seo/entityPath";
import UniversityDetail from "@/components/education/university-listing/UniversityDetail";
import { permanentRedirect } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbList } from "@/components/seo/helpers";
import { fetchUniversity } from "./data";

export default async function UniversityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const segment = (await params).id;
  const id = entityId(segment);
  const university = await fetchUniversity(id);
  const path = entityPath("/universities", id, university?.name);
  if (university?.name && path !== `/universities/${segment}`) {
    permanentRedirect(path + queryString(await searchParams));
  }
  const url = absoluteUrl(path);
  return (
    <>
      {university?.name && (
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "CollegeOrUniversity",
              name: university.name,
              url,
              ...(university.location
                ? { address: { "@type": "PostalAddress", addressLocality: university.location } }
                : {}),
            },
            breadcrumbList([
              { name: "Home", url: absoluteUrl("/") },
              { name: "Universities", url: absoluteUrl("/universities/nepali") },
              { name: university.name, url },
            ]),
          ]}
        />
      )}
      <UniversityDetail key={id} initialUniversity={university} />
    </>
  );
}
