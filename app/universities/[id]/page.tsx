import UniversityDetail from "@/components/education/university-listing/UniversityDetail";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbList } from "@/components/seo/helpers";
import { fetchUniversity } from "./data";

export default async function UniversityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const university = await fetchUniversity(id);
  const url = absoluteUrl(`/universities/${id}`);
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
