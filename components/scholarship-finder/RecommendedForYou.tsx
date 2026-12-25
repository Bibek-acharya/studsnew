"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, GraduationCap } from "lucide-react";
import { useAuth } from "@/services/AuthContext";
import { apiService, scholarshipApi } from "@/services/api";
import { profileApi } from "@/services/profile.api";
import { recommendRequest } from "@/lib/scholarshipMatch";
import { isAdmissionClosed } from "@/lib/universityDisplay";

export default function RecommendedForYou() {
  const { isAuthenticated } = useAuth();
  // null: the profile is too thin to match on.
  const [items, setItems] = useState<any[] | null | undefined>(undefined);

  useEffect(() => {
    if (!isAuthenticated) return;
    let stale = false;
    (async () => {
      try {
        const [context, profile] = await Promise.all([
          profileApi.getRecommendationContext(),
          apiService.getProfile(),
        ]);
        const request = recommendRequest(context.data, profile.data);
        if (!request) {
          if (!stale) setItems(null);
          return;
        }
        const res = await scholarshipApi.recommendScholarships(request);
        const open: any[] = (res.data?.scholarships || []).filter((s: any) => !isAdmissionClosed(s.deadline));
        const sameLevel = open.filter((s) => s.breakdown?.educationLevel > 0);
        const wanted = String(context.data.preferences?.preferences?.scholarship_type || "").split(" ")[0].toLowerCase();
        const boost = (s: any) =>
          s.score + (wanted && `${s.fundingType} ${s.scholarshipType}`.toLowerCase().includes(wanted) ? 10 : 0);
        if (!stale) setItems((sameLevel.length ? sameLevel : open).sort((a, b) => boost(b) - boost(a)).slice(0, 6));
      } catch {
        // Recommendations are extra; the full list below still works.
        if (!stale) setItems([]);
      }
    })();
    return () => {
      stale = true;
    };
  }, [isAuthenticated]);

  const incomplete = !isAuthenticated || items === null;
  if (!incomplete && !items?.length) return null;

  return (
    <section aria-label="Recommended Scholarships for You" className="mb-8 rounded-md border border-blue-100 bg-blue-50/40 p-5">
      <h2 className="mb-4 text-[20px] font-bold text-gray-900">Recommended Scholarships for You</h2>
      {incomplete ? (
        <p className="text-[14px] text-gray-600">
          {isAuthenticated
            ? "Complete your profile with your education and preferred field to get better recommendations. "
            : "Sign in and complete your profile to get recommendations that match you. "}
          <Link href="/user/dashboard/profile" className="font-semibold text-blue-600 hover:underline">
            Complete profile
          </Link>
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items!.map((s) => (
            <Link
              key={s.id}
              href={`/scholarship-finder/${s.slug || s.id}`}
              className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md"
            >
              <h3 className="line-clamp-2 text-[15px] font-bold text-slate-900">{s.title}</h3>
              {s.degreeLevel && (
                <span className="flex items-center gap-1.5 text-[12px] text-gray-600">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <span className="truncate">{s.degreeLevel}</span>
                </span>
              )}
              {s.deadline && (
                <span className="flex items-center gap-1.5 text-[12px] text-gray-600">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  Deadline: {s.deadline}
                </span>
              )}
              <span className="mt-auto flex items-center gap-1 text-[13px] font-semibold text-blue-600">
                View Details <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
