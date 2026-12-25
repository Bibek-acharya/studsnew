import { entityPath } from "@/lib/seo/entityPath";
import Link from "next/link";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export interface CollegeLink {
  id: number;
  institution_name: string;
  district?: string;
}

export async function fetchColleges(query: string): Promise<CollegeLink[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/institutions/public?${query}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    return (await res.json())?.data?.institutions ?? [];
  } catch {
    return [];
  }
}

/** Plain server-rendered links between related pages. Renders nothing when empty. */
export default function RelatedColleges({ title, colleges }: { title: string; colleges: CollegeLink[] }) {
  if (colleges.length === 0) return null;
  return (
    <nav aria-label={title} className="mx-auto w-full max-w-350 px-4 py-8 sm:px-6">
      <h2 className="mb-4 text-xl font-bold text-gray-900">{title}</h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {colleges.map((college) => (
          <li key={college.id}>
            <Link href={entityPath("/find-college", `inst_${college.id}`, college.institution_name)} className="text-sm font-medium text-brand-blue hover:underline">
              {college.institution_name}
            </Link>
            {college.district && <span className="text-sm text-gray-500"> · {college.district}</span>}
          </li>
        ))}
      </ul>
    </nav>
  );
}
