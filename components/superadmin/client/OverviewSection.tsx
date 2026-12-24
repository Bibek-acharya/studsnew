"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  Building2,
  HandHeart,
  Clock,
  BarChart3,
  MessageSquare,
  Settings,
  RefreshCw,
  Mail,
  FileText,
  Bell,
  ChevronRight,
  GraduationCap,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { apiService } from "@/services/api";
import type { SuperadminDashboardOverview } from "@/services/api.types";
import { superadminAnalyticsApi, UsersAnalytics, SeriesPoint } from "@/services/superadminAnalyticsApi";

type RangeKey = "24h" | "7d" | "30d";

const RANGE_TABS: { key: RangeKey; label: string; daysBack: number }[] = [
  { key: "24h", label: "24h", daysBack: 0 },
  { key: "7d", label: "7d", daysBack: 6 },
  { key: "30d", label: "30d", daysBack: 29 },
];

const EMPTY_STATS = { total_students: 0, total_institutions: 0, total_providers: 0, pending_institutions: 0, pending_providers: 0 };

const LEVEL_COLOURS = ["#2563EB", "#16A34A", "#9333EA", "#D97706", "#DC2626", "#0E7C66", "#8A90A8"];

const CARD = "rounded-2xl border border-[#E4E7F2] bg-white";

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (!Number.isFinite(mins) || mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

const STATUS_TONE: Record<string, string> = {
  active: "bg-green-50 text-green-700",
  suspended: "bg-red-50 text-red-700",
};

const ACTIVITY_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  student: { icon: Users, tone: "bg-[#EEF3FF] text-[#2563EB]" },
  institution: { icon: Building2, tone: "bg-[#EAF7EE] text-[#16A34A]" },
  provider: { icon: HandHeart, tone: "bg-[#F4ECFE] text-[#9333EA]" },
  resource: { icon: FileText, tone: "bg-[#FEF5E7] text-[#D97706]" },
};

const APPROVAL_TARGET: Record<string, { label: string; section: string }> = {
  institution: { label: "Institution", section: "pending-institutions" },
  provider: { label: "Provider", section: "pending-providers" },
  resource: { label: "Study resource", section: "study-resources" },
};

export default function OverviewSection({ setActiveSection }: { setActiveSection: (s: string) => void }) {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [overview, setOverview] = useState<SuperadminDashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiService.getSuperadminDashboardStats().catch(() => null),
      apiService.getSuperadminDashboardOverview().catch(() => null),
    ])
      .then(([statsRes, overviewRes]) => {
        if (statsRes?.data) setStats(statsRes.data);
        if (overviewRes?.data) setOverview(overviewRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const fmt = (n: number) => n.toLocaleString();
  const val = (n: number) => (loading ? "..." : fmt(n));

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  const pendingResources = overview?.pending_resources ?? 0;
  const waiting = stats.pending_institutions + stats.pending_providers + pendingResources;

  const statCards: { label: string; value: string; icon: LucideIcon; tone: string; section: string }[] = [
    { label: "Total Students", value: val(stats.total_students), icon: Users, tone: "bg-[#EEF3FF] text-[#2563EB]", section: "user-management" },
    { label: "Total Institutions", value: val(stats.total_institutions), icon: Building2, tone: "bg-[#EAF7EE] text-[#16A34A]", section: "institution-overview" },
    { label: "Total Providers", value: val(stats.total_providers), icon: HandHeart, tone: "bg-[#F4ECFE] text-[#9333EA]", section: "provider-overview" },
    { label: "Pending Institutions", value: val(stats.pending_institutions), icon: Clock, tone: "bg-[#FEF5E7] text-[#D97706]", section: "pending-institutions" },
    { label: "Pending Providers", value: val(stats.pending_providers), icon: Clock, tone: "bg-[#EEF0FF] text-[#4F46E5]", section: "pending-providers" },
    { label: "Pending Resources", value: val(pendingResources), icon: FileText, tone: "bg-[#E3F5F0] text-[#0E7C66]", section: "study-resources" },
  ];

  const quick: { label: string; icon: LucideIcon; tone: string; section: string }[] = [
    { label: "Manage Users", icon: Users, tone: "text-[#2563EB]", section: "user-management" },
    { label: "Notifications", icon: Bell, tone: "text-[#D97706]", section: "manage-notification" },
    { label: "Study Resources", icon: FileText, tone: "text-[#0E7C66]", section: "study-resources" },
    { label: "Analytics", icon: BarChart3, tone: "text-[#16A34A]", section: "analytics" },
    { label: "Messages", icon: MessageSquare, tone: "text-[#9333EA]", section: "message-inquiry" },
    { label: "Settings", icon: Settings, tone: "text-[#5B6178]", section: "settings" },
  ];

  const levels = overview?.students_by_level ?? [];
  const levelTotal = levels.reduce((sum, l) => sum + l.count, 0);
  let acc = 0;
  const donut = levels.length
    ? `conic-gradient(${levels
        .map((l, i) => {
          const from = (acc / levelTotal) * 360;
          acc += l.count;
          const to = (acc / levelTotal) * 360;
          return `${LEVEL_COLOURS[i % LEVEL_COLOURS.length]} ${from.toFixed(1)}deg ${to.toFixed(1)}deg`;
        })
        .join(", ")})`
    : "#E4E7F2";

  const rowButton =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#F6F7FB] focus-visible:outline-2 focus-visible:outline-[#2563EB]";

  return (
    <div className="text-[#0B1035]">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-2/3 xl:w-8/12 flex flex-col gap-6 min-w-0">
          {/* Hero */}
          <section className="relative flex min-h-[240px] items-center overflow-hidden rounded-2xl bg-[#0000ff]">
            <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-white opacity-[0.04] rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 h-[240px] w-[240px] bg-white opacity-[0.15] rounded-full translate-x-[35%] pointer-events-none" />
            <div className="relative z-10 flex w-full flex-col items-start gap-3 px-6 py-8 md:max-w-[75%] md:px-10">
              <span className="rounded-md bg-white/20 px-3 py-1.5 text-xs font-medium text-white md:text-sm">
                {dateStr} {timeStr}
              </span>
              <h1 className="m-0 text-2xl font-bold leading-tight tracking-wide text-white md:text-[28px]">
                Welcome back, Super Admin 👋
              </h1>
              <p className="m-0 text-sm font-medium text-[#cbd0fa] md:text-[15px]">
                Monitor and control all platforms from one place
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection(stats.pending_institutions ? "pending-institutions" : stats.pending_providers ? "pending-providers" : "study-resources")}
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-[#0000ff] hover:bg-[#EEF0F8]"
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {loading ? "Pending approvals" : `${fmt(waiting)} waiting for approval`}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection("manage-notification")}
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-white/60 bg-transparent px-4 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <Mail size={16} aria-hidden="true" />
                  Email students
                </button>
              </div>
            </div>
          </section>

          {/* Overview stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setActiveSection(card.section)}
                  className={`${CARD} flex items-center gap-4 p-5 text-left transition-[box-shadow,border-color] hover:border-[#C9CEFF] hover:shadow-[0_6px_18px_rgba(11,16,53,0.08)] focus-visible:outline-2 focus-visible:outline-[#2563EB]`}
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.tone}`}>
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-xs font-medium text-[#5B6178]">{card.label}</span>
                    <span className="text-xl font-bold">{card.value}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <UserAnalyticsCard />

          {/* Students by level */}
          <section className={`${CARD} p-5`}>
            <div className="mb-4">
              <h2 className="m-0 text-lg font-bold">Students by level</h2>
              <span className="text-xs text-[#5B6178]">Based on each student&apos;s latest education entry</span>
            </div>
            {levels.length === 0 ? (
              <p className="m-0 py-6 text-center text-sm text-[#5B6178]">No students yet.</p>
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <div
                  aria-hidden="true"
                  className="relative h-36 w-36 shrink-0 rounded-full"
                  style={{ background: donut }}
                >
                  <div className="absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-white">
                    <strong className="text-xl">{fmt(levelTotal)}</strong>
                    <span className="text-xs text-[#5B6178]">students</span>
                  </div>
                </div>
                <div className="flex w-full min-w-0 flex-col">
                  {levels.map((l, i) => (
                    <button
                      key={l.level}
                      type="button"
                      onClick={() => setActiveSection("user-management")}
                      className={rowButton}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ background: LEVEL_COLOURS[i % LEVEL_COLOURS.length] }}
                      />
                      <span className="flex-1 truncate text-sm">{l.level}</span>
                      <strong className="text-sm">{fmt(l.count)}</strong>
                      <span className="w-10 text-right text-xs text-[#5B6178]">
                        {Math.round((l.count / levelTotal) * 100)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Newest students */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-lg font-bold">Newest students</h2>
              <button
                type="button"
                onClick={() => setActiveSection("user-management")}
                className="text-sm font-semibold text-[#2563EB] hover:underline"
              >
                View all students
              </button>
            </div>
            {(overview?.newest_students.length ?? 0) === 0 ? (
              <p className="m-0 py-6 text-center text-sm text-[#5B6178]">No students yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs uppercase text-[#5B6178]">
                      <th className="py-2 pr-3 font-semibold">Student</th>
                      <th className="py-2 pr-3 font-semibold">Joined</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7F2]">
                    {overview?.newest_students.map((st) => (
                      <tr key={st.id}>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-xs font-bold text-[#2563EB]">
                              {initialsOf(st.name)}
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-semibold">{st.name}</span>
                              <span className="truncate text-xs text-[#5B6178]">
                                {st.level || st.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-sm text-[#5B6178]">
                          {new Date(st.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </td>
                        <td className="py-3 pr-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_TONE[st.status] ?? "bg-gray-100 text-gray-600"}`}>
                            {st.status || "active"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="w-full lg:w-1/3 xl:w-4/12 flex flex-col gap-6 min-w-0">
          {/* Quick actions */}
          <section className={`${CARD} p-5`}>
            <div className="mb-4">
              <h2 className="m-0 text-lg font-bold">Quick Actions</h2>
              <span className="text-xs text-[#5B6178]">Common admin tasks</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {quick.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setActiveSection(q.section)}
                    className="flex flex-col items-center gap-2 rounded-lg bg-gray-50 p-4 transition-all duration-150 hover:bg-blue-50 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
                  >
                    <Icon size={24} className={q.tone} aria-hidden="true" />
                    <span className="text-xs font-medium text-gray-700">{q.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Pending approvals */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3">
              <h2 className="m-0 text-lg font-bold">Pending approvals</h2>
              <span className="text-xs text-[#5B6178]">Registrations and uploads waiting for you</span>
            </div>
            {(overview?.pending_approvals.length ?? 0) === 0 ? (
              <p className="m-0 py-4 text-center text-sm text-[#5B6178]">All caught up. Nothing is waiting.</p>
            ) : (
              <div className="flex flex-col">
                {overview?.pending_approvals.map((a) => {
                  const target = APPROVAL_TARGET[a.kind];
                  const look = ACTIVITY_ICON[a.kind];
                  const Icon = look.icon;
                  return (
                    <button
                      key={`${a.kind}-${a.id}`}
                      type="button"
                      onClick={() => setActiveSection(target.section)}
                      className={rowButton}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${look.tone}`}>
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B6178]">{target.label}</span>
                        <span className="truncate text-sm font-semibold">{a.title}</span>
                        <span className="truncate text-xs text-[#5B6178]">{a.sub} · {timeAgo(a.created_at)}</span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-[#5B6178]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent activity */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3">
              <h2 className="m-0 text-lg font-bold">Recent activity</h2>
              <span className="text-xs text-[#5B6178]">New signups and submissions</span>
            </div>
            {(overview?.recent_activity.length ?? 0) === 0 ? (
              <p className="m-0 py-4 text-center text-sm text-[#5B6178]">No recent activity.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {overview?.recent_activity.map((a, i) => {
                  const look = ACTIVITY_ICON[a.kind] ?? { icon: GraduationCap, tone: "bg-gray-50 text-gray-500" };
                  const Icon = look.icon;
                  return (
                    <div key={`${a.kind}-${i}`} className="flex items-start gap-3 px-3 py-2">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${look.tone}`}>
                        <Icon size={15} aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-semibold">{a.title}</span>
                        <span className="truncate text-xs text-[#5B6178]">{a.detail} • {timeAgo(a.created_at)}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function UserAnalyticsCard() {
  const [range, setRange] = useState<RangeKey>("7d");
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<UsersAnalytics | null>(null);
  const [error, setError] = useState(false);
  const [loadedRange, setLoadedRange] = useState<RangeKey | null>(null);

  useEffect(() => {
    let active = true;
    const tab = RANGE_TABS.find((t) => t.key === range) ?? RANGE_TABS[1];
    const today = new Date();
    const from = new Date(today);
    from.setDate(from.getDate() - tab.daysBack);
    superadminAnalyticsApi.getUsers(toISODate(from), toISODate(today))
      .then((res) => {
        if (!active) return;
        setData(res?.data ?? null);
        setError(false);
      })
      .catch(() => {
        if (!active) return;
        setData(null);
        setError(true);
      })
      .finally(() => {
        if (active) setLoadedRange(range);
      });
    return () => {
      active = false;
    };
  }, [range, attempt]);

  const loading = loadedRange !== range;

  const series: SeriesPoint[] = data?.series ?? [];
  const sumValues = (key: string) => series.reduce((acc, p) => acc + (p.values?.[key] ?? 0), 0);

  const newStudents = sumValues("students");
  const newInstitutions = sumValues("institutions");
  const newProviders = sumValues("providers");
  const active7d = data?.totals?.active_7d ?? 0;
  const activationPct = data?.totals?.activation_pct ?? 0;

  const buckets = series.map((p) => ({
    label: p.bucket,
    total: (p.values?.students ?? 0) + (p.values?.institutions ?? 0) + (p.values?.providers ?? 0),
    students: p.values?.students ?? 0,
    institutions: p.values?.institutions ?? 0,
    providers: p.values?.providers ?? 0,
  }));
  const maxTotal = Math.max(...buckets.map((b) => b.total), 1);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-800">User Analytics</h3>
          <p className="text-xs text-gray-500">New signups and activation</p>
        </div>
        <div className="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-100 w-max">
          {RANGE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setRange(t.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 ${
                range === t.key
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-5 space-y-4 animate-pulse">
          <div className="grid grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 bg-gray-50 rounded-lg" />
            ))}
          </div>
          <div className="h-20 bg-gray-50 rounded-lg" />
        </div>
      ) : error ? (
        <div className="p-8 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-gray-500">Failed to load user analytics.</p>
          <button
            type="button"
            onClick={() => {
              setAttempt((a) => a + 1);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 cursor-pointer transition-colors"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : (
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <RangeStat icon={<Users size={16} />} color="text-blue-600" bg="bg-blue-50" label="New Students" value={newStudents} />
            <RangeStat icon={<Building2 size={16} />} color="text-green-600" bg="bg-green-50" label="New Institutions" value={newInstitutions} />
            <RangeStat icon={<HandHeart size={16} />} color="text-purple-600" bg="bg-purple-50" label="New Providers" value={newProviders} />
          </div>

          {buckets.length > 0 ? (
            <div className="flex gap-1 h-44 border-b border-gray-100" role="img" aria-label={`New signups per day over ${range}`}>
              {buckets.map((b, i) => (
                <div
                  key={b.label ?? i}
                  title={`${b.label}: ${b.students} students, ${b.institutions} institutions, ${b.providers} providers`}
                  className="flex-1 flex flex-col items-center gap-1 min-w-[4px] group"
                >
                  {/* The bar's % height needs this flex-1 box to have a real height. */}
                  <div className="w-full flex-1 min-h-0 flex flex-col justify-end items-center">
                    {buckets.length <= 10 && (
                      <span className="text-[11px] font-semibold text-gray-500">{b.total}</span>
                    )}
                    <div
                      className="w-full max-w-11 rounded-t-md bg-blue-500/80 group-hover:bg-blue-600 transition-colors"
                      style={{ height: `${Math.max((b.total / maxTotal) * 85, b.total > 0 ? 6 : 2)}%` }}
                    />
                  </div>
                  {buckets.length <= 10 && (
                    <span className="text-[11px] text-gray-400">{b.label?.slice(5, 10)}</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="h-20 flex items-center justify-center text-sm text-gray-400">No signup activity in this period.</div>
          )}

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
              <span className="text-xs font-medium text-gray-500">Active (7d)</span>
              <span className="text-sm font-bold text-gray-800">{active7d.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
              <span className="text-xs font-medium text-gray-500">Activation</span>
              <span className="text-sm font-bold text-gray-800">{activationPct}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RangeStat({
  icon,
  color,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  color: string;
  bg: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-9 h-9 rounded-full ${bg} ${color} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium mb-0.5">{label}</p>
        <h4 className="text-lg font-bold text-gray-800">{value.toLocaleString()}</h4>
      </div>
    </div>
  );
}
