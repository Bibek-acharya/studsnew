"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  FileText,
  GraduationCap,
  MessageSquare,
  ClipboardList,
  Calendar,
  Inbox,
  Star,
  Eye,
} from "lucide-react";
import type { InstitutionDashboardOverview } from "@/services/api.types";
import SectionHeader from "../shared/SectionHeader";
import StatCard from "../shared/StatCard";
import CalendarWidget from "../shared/CalendarWidget";

const STAGE_COLOURS = ["#2563EB", "#16A34A", "#D97706", "#9333EA", "#DC2626", "#0E7C66"];

const OverviewPage: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<{
    total_programs: number;
    total_students: number;
    active_students: number;
    active_entrances: number;
    pending_bookings: number;
    unread_messages: number;
    active_programs: number;
    pending_applications?: number;
    profile_views_week?: number;
    profile_views_prev_week?: number;
  } | null>(null);
  const [reviews, setReviews] = useState<
    { id: number; user_name: string; user_initials: string; rating: number; pros: string; summary_title: string; created_at: string }[]
  >([]);
  const [overview, setOverview] = useState<InstitutionDashboardOverview | null>(null);
  const [institutionName, setInstitutionName] = useState("");
  const [loading, setLoading] = useState(true);
  const [recentAdmissions, setRecentAdmissions] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
      const token = localStorage.getItem("institutionToken");
      if (!token) {
        setLoading(false);
        return;
      }

      const authHeaders = { Authorization: `Bearer ${token}` };

      const [dashboardRes, profileRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/institution/dashboard`, {
          headers: authHeaders,
        }).then(r => r.json()),
        fetch(`${API_BASE_URL}/api/v1/institution/profile`, {
          headers: authHeaders,
        }).then(r => r.json()),
      ]);

      if (dashboardRes?.success) setDashboardData(dashboardRes.data);
      if (profileRes?.success) setInstitutionName(profileRes.data?.institution_name || "");

      try {
        const overviewRes = await fetch(`${API_BASE_URL}/api/v1/institution/dashboard/overview`, {
          headers: authHeaders,
        }).then(r => r.json());
        if (overviewRes?.success) setOverview(overviewRes.data);
      } catch {}

      try {
        const reviewsRes = await fetch(`${API_BASE_URL}/api/v1/institution/reviews?limit=3`, {
          headers: authHeaders,
        }).then(r => r.json());
        if (reviewsRes?.success && Array.isArray(reviewsRes.data?.reviews)) setReviews(reviewsRes.data.reviews);
      } catch {}

      try {
        const admissionsRes = await fetch(`${API_BASE_URL}/api/v1/institution/admissions`, {
          headers: authHeaders,
        }).then(r => r.json());
        if (admissionsRes?.success && Array.isArray(admissionsRes.data)) {
          setRecentAdmissions(admissionsRes.data.slice(0, 5));
        }
      } catch {}
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const interval = setInterval(fetchData, 30000);

    const handleDataChanged = () => fetchData();
    window.addEventListener("institution-data-changed", handleDataChanged);

    return () => {
      clearInterval(interval);
      window.removeEventListener("institution-data-changed", handleDataChanged);
    };
  }, [fetchData]);

  const formatNumber = (n: number | undefined | null) => {
    if (n === undefined || n === null) return "—";
    return n.toLocaleString();
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const BASE = "/institution-zone/dashboard";
  const pipeline = overview?.pipeline ?? [];
  const pipelineTotal = pipeline.reduce((n, p) => n + p.count, 0);
  const topPrograms = overview?.top_programs ?? [];
  const topMax = Math.max(1, ...topPrograms.map((t) => t.count));
  const upcoming = overview?.upcoming ?? [];
  const nowMonth = new Date();
  const eventDays = upcoming
    .map((u) => new Date(u.at))
    .filter((d) => d.getMonth() === nowMonth.getMonth() && d.getFullYear() === nowMonth.getFullYear())
    .map((d) => d.getDate());

  const thisWeek = dashboardData?.profile_views_week ?? 0;
  const lastWeek = dashboardData?.profile_views_prev_week ?? 0;
  const viewsTrend = lastWeek > 0
    ? { value: `${thisWeek >= lastWeek ? "+" : "-"}${Math.round((Math.abs(thisWeek - lastWeek) / lastWeek) * 100)}% this week`, positive: thisWeek >= lastWeek }
    : { value: "Last 7 days", positive: true };

  const STATS: {
    label: string;
    value: number | undefined;
    href: string;
    icon: React.ReactNode;
    bg: string;
    fg: string;
    trend?: { value: string; positive: boolean };
    badge?: { label: string; color: string };
  }[] = [
    { label: "Total Students", value: dashboardData?.total_students, href: `${BASE}/students`, icon: <Users size={24} />, bg: "bg-blue-50", fg: "text-blue-600", trend: { value: "All time", positive: true } },
    { label: "Active Students", value: dashboardData?.active_students, href: `${BASE}/students`, icon: <Users size={24} />, bg: "bg-green-50", fg: "text-green-600", trend: { value: "Enrolled", positive: true } },
    { label: "Total Programs", value: dashboardData?.total_programs, href: `${BASE}/course`, icon: <FileText size={24} />, bg: "bg-indigo-50", fg: "text-indigo-600" },
    { label: "Active Entrances", value: dashboardData?.active_entrances, href: `${BASE}/entrance`, icon: <ClipboardList size={24} />, bg: "bg-amber-50", fg: "text-amber-600", badge: { label: "Active", color: "green" } },
    { label: "Pending Bookings", value: dashboardData?.pending_bookings, href: `${BASE}/counselling/requests`, icon: <Calendar size={24} />, bg: "bg-orange-50", fg: "text-orange-600", badge: { label: "Pending", color: "yellow" } },
    { label: "Unread Messages", value: dashboardData?.unread_messages, href: `${BASE}/message`, icon: <MessageSquare size={24} />, bg: "bg-purple-50", fg: "text-purple-600", badge: { label: "Unread", color: "red" } },
    { label: "Active Programs", value: dashboardData?.active_programs, href: `${BASE}/course`, icon: <GraduationCap size={24} />, bg: "bg-red-50", fg: "text-red-600", badge: { label: "Active", color: "green" } },
    { label: "Profile Views", value: dashboardData?.profile_views_week, href: `${BASE}/analytics`, icon: <Eye size={24} />, bg: "bg-sky-50", fg: "text-sky-700", trend: viewsTrend },
    { label: "Pending Applications", value: dashboardData?.pending_applications, href: `${BASE}/admission/applications`, icon: <Inbox size={24} />, bg: "bg-indigo-50", fg: "text-indigo-700", badge: { label: "Needs review", color: "yellow" } },
  ];

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8">
        <SectionHeader title="Dashboard" breadcrumbItems={[{ label: "Dashboard" }, { label: "Overview" }]} />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <SectionHeader
        title="Dashboard"
        breadcrumbItems={[
          { label: "Dashboard" },
          { label: "Overview" },
        ]}
      />

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-2/3 xl:w-8/12 flex flex-col gap-6">
          <div className="relative w-full h-[200px] bg-[#0000ff] rounded-xl overflow-hidden flex items-center">
            <div className="absolute top-0 right-0 w-[250px] h-[250px] bg-white opacity-[0.04] rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
            <div className="absolute top-0 right-0 w-[180px] h-[180px] bg-white opacity-[0.05] rounded-full translate-x-1/4 -translate-y-1/4 pointer-events-none" />
            <div className="absolute -right-[100px] top-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-white/40 rounded-full pointer-events-none" />
            <div className="absolute right-4 bottom-0 w-[260px] h-[200px] pointer-events-none">
              <img src="/hello.svg" alt="" className="w-full h-full object-contain" />
            </div>
            <div className="relative z-10 px-6 md:px-10 flex flex-col items-start w-full md:max-w-[55%]">
              <div className="flex items-center gap-2 text-white/70 text-xs font-medium mb-5 bg-white/50 px-3 py-1 rounded-full backdrop-blur-sm">
                <Calendar className="w-3.5 h-3.5" />
                <span>{new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })} {new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()}</span>
              </div>
              <h1 className="text-white text-xl md:text-2xl leading-tight font-bold tracking-wide mb-1">
                {getGreeting()}{institutionName ? `, ${institutionName}` : ""} 👋
              </h1>
              <p className="text-[#cbd0fa] text-sm md:text-md font-medium">
                Welcome to your College Dashboard
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-6">
            {STATS.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                className="block rounded-xl focus-visible:outline-2 focus-visible:outline-blue-600 [&>div]:transition-shadow [&>div]:hover:shadow-md"
              >
                <StatCard
                  icon={c.icon}
                  iconBg={c.bg}
                  iconColor={c.fg}
                  label={c.label}
                  value={formatNumber(c.value)}
                  trend={c.trend}
                  badge={c.badge}
                />
              </Link>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Application pipeline</h3>
                <span className="text-xs text-gray-500">{pipelineTotal} application{pipelineTotal === 1 ? "" : "s"} in total</span>
              </div>
              <Link href="/institution-zone/dashboard/admission/applications" className="text-sm font-semibold text-blue-600 hover:underline">
                Open
              </Link>
            </div>
            {pipeline.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">No applications yet.</p>
            ) : (
              <>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                  {pipeline.map((p, i) => (
                    <span
                      key={p.stage}
                      title={`${p.stage}: ${p.count}`}
                      style={{ width: `${(p.count / pipelineTotal) * 100}%`, background: STAGE_COLOURS[i % STAGE_COLOURS.length] }}
                    />
                  ))}
                </div>
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {pipeline.map((p, i) => (
                    <li key={p.stage} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: STAGE_COLOURS[i % STAGE_COLOURS.length] }} />
                      <span className="flex-1 capitalize text-gray-600">{p.stage.replace(/_/g, " ")}</span>
                      <strong className="text-gray-800">{p.count}</strong>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {(
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">Recent admission requests</h3>
                <Link href="/institution-zone/dashboard/admission/applications" className="text-sm font-semibold text-blue-600 hover:underline">View all</Link>
              </div>
              {recentAdmissions.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-500">No admission requests yet.</p>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Student</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Course</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentAdmissions.map((admission: any, i: number) => (
                      <tr key={admission.id || i} className="hover:bg-gray-50">
                        <td className="px-5 py-3 text-sm font-medium text-gray-900">
                          {admission.student_name || "—"}
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600">
                          {admission.program_name || "—"}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            admission.status === "confirmed" || admission.status === "approved"
                              ? "bg-green-100 text-green-700"
                              : admission.status === "pending"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-gray-100 text-gray-700"
                          }`}>
                            {admission.status || "—"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-500">
                          {admission.created_at ? new Date(admission.created_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">Latest reviews</h3>
              <Link href={`${BASE}/reviews`} className="text-sm font-semibold text-blue-600 hover:underline">All reviews</Link>
            </div>
            {reviews.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">No reviews yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100">
                {reviews.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                      {r.user_initials || "?"}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm text-gray-800">{r.user_name || "Student"}</strong>
                        <span className="flex items-center gap-0.5" aria-label={`${r.rating.toFixed(1)} out of 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} size={13} aria-hidden="true" className={n <= Math.round(r.rating) ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
                          ))}
                        </span>
                        <span className="text-xs text-gray-500">{r.rating.toFixed(1)}</span>
                      </span>
                      <span className="line-clamp-2 text-sm text-gray-600">{r.summary_title || r.pros}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="mb-4 text-lg font-bold text-gray-800">Most applied programs</h3>
            {topPrograms.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">No applications yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {topPrograms.map((t) => (
                  <li key={t.program} className="flex items-center gap-3 text-sm">
                    <span className="w-40 shrink-0 truncate text-gray-600" title={t.program}>{t.program}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <span className="block h-full rounded-full bg-blue-600" style={{ width: `${(t.count / topMax) * 100}%` }} />
                    </span>
                    <strong className="w-8 text-right text-gray-800">{t.count}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="w-full lg:w-1/3 xl:w-4/12 flex flex-col gap-6">
          <CalendarWidget eventDays={eventDays} />
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="mb-3 text-lg font-bold text-gray-800">Coming up</h3>
            {upcoming.length === 0 ? (
              <p className="py-3 text-center text-sm text-gray-500">Nothing scheduled.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {upcoming.map((u, i) => (
                  <li key={`${u.kind}-${i}`} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold text-gray-800">{u.title}</span>
                      <span className="text-xs text-gray-500">
                        {u.kind} · {new Date(u.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
