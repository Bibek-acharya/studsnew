"use client";

import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Bookmark,
  BookOpenCheck,
  MessageCircle,
  Clock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  GraduationCap,
  AlertCircle,
  Activity,
  Users,
  Phone,
  AtSign,
  Search,
  Plus,
  UserCircle,
} from "lucide-react";
import {
  apiService,
  DashboardStats,
  RecentApplicationItem,
  CalendarEventItem,
  CounsellingBookingItem,
} from "@/services/api";
import { mockTestsApi, type MockTestProgress } from "@/services/mockTestsApi";
import { notificationClient } from "@/services/notificationClient";
import {
  toNotificationItem,
  type NotificationItem,
} from "@/features/notifications/types";
import { useAuth } from "@/services/AuthContext";
import { SkeletonStatsGrid } from "@/components/ui/Skeleton";
import { AlertTriangle } from "lucide-react";

export default function DashboardSection() {
  const { user } = useAuth();
  const [deletionInfo, setDeletionInfo] = useState<{
    scheduled_deletion_at: string;
    days_remaining: number;
  } | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentApps, setRecentApps] = useState<RecentApplicationItem[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [activities, setActivities] = useState<NotificationItem[]>([]);
  const [progress, setProgress] = useState<MockTestProgress | null>(null);
  const [bookings, setBookings] = useState<CounsellingBookingItem[]>([]);
  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, appsRes, eventsRes, notifRes, delRes, bookingsRes, progressRes] =
          await Promise.all([
            apiService.getDashboardStats(),
            apiService.getRecentApplications(),
            apiService.getCalendarEvents(),
            notificationClient.listNotifications(1, { limit: 5 }),
            apiService.getDeletionStatus(),
            // Sessions are a secondary tile: a failure leaves it at zero.
            apiService
              .getMyCounsellingBookings()
              .catch(() => null),
            mockTestsApi.getMyProgress().catch(() => null),
          ]);
        setProgress(progressRes);
        setBookings(bookingsRes?.data?.bookings ?? []);
        setStats(statsRes.data);
        setRecentApps(appsRes.data.applications);
        setEvents(eventsRes.data);
        setActivities(notifRes.data.notifications.map(toNotificationItem));
        if (delRes.data?.scheduled_deletion_at)
          setDeletionInfo(delRes.data as { scheduled_deletion_at: string; days_remaining: number });
      } catch {
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const now = new Date();
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const eventDay = (e: CalendarEventItem) => ymd(new Date(e.start_date));
  const eventDays = new Set(events.map(eventDay));

  const monthLabel = viewMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const firstWeekday = viewMonth.getDay();
  const daysInMonth = new Date(
    viewMonth.getFullYear(),
    viewMonth.getMonth() + 1,
    0,
  ).getDate();
  const calendarCells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1),
    ),
  ];
  const shiftMonth = (by: number) =>
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));

  const todayKey = ymd(now);
  const selectedKey = ymd(selectedDay);
  const dayEvents = events.filter((e) => eventDay(e) === selectedKey);
  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Counselling sessions that are still ahead of the student.
  const upcomingSessions = bookings
    .filter(
      (b) =>
        b.session_date >= todayKey &&
        !["cancelled", "rejected"].includes(b.status.toLowerCase()),
    )
    .sort((a, b) =>
      (a.session_date + a.session_time).localeCompare(
        b.session_date + b.session_time,
      ),
    );

  // Deadlines, events and sessions in one date-ordered list.
  type ComingUp = {
    key: string;
    title: string;
    kind: string;
    when: Date;
    href: string;
  };
  const comingUp: ComingUp[] = [
    ...events
      .filter((e) => new Date(e.start_date).getTime() >= now.getTime() - 3600_000)
      .map((e) => ({
        key: `e${e.id}`,
        title: e.title,
        kind: e.type || "Event",
        when: new Date(e.start_date),
        href: "/user/dashboard/calendar",
      })),
    ...upcomingSessions.map((b) => ({
      key: `b${b.id}`,
      title: `Counselling · ${b.college}`,
      kind: "Session",
      when: new Date(`${b.session_date}T${b.session_time || "00:00"}`),
      href: "/user/dashboard/counselling",
    })),
  ]
    .filter((item) => !Number.isNaN(item.when.getTime()))
    .sort((a, b) => a.when.getTime() - b.when.getTime())
    .slice(0, 4);

  const daysLeft = (d: Date) => {
    const diff = Math.ceil(
      (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() -
        new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
        86_400_000,
    );
    if (diff <= 0) return "Today";
    if (diff === 1) return "Tomorrow";
    return `${diff} days`;
  };

  const timeAgo = (dateStr: string) => {
    const now2 = new Date();
    const date = new Date(dateStr);
    const diffMs = now2.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins} minutes ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const formattedDate = now.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
  const formattedTime = now
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();

  const getStatusStyle = (status: string) => {
    const s = status.toLowerCase();
    if (s === "accepted" || s === "approved" || s === "completed")
      return "bg-green-100 text-green-700";
    if (s === "pending") return "bg-yellow-100 text-yellow-700";
    if (s === "submitted") return "bg-blue-100 text-blue-700";
    if (s === "draft") return "bg-orange-100 text-orange-700";
    if (s === "rejected" || s === "denied") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-600";
  };

  const getCollegeInitial = (name: string) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const getInitialBg = (name: string) => {
    const colors = [
      "bg-indigo-100 text-brand-blue",
      "bg-red-100 text-red-600",
      "bg-purple-100 text-purple-600",
      "bg-green-100 text-green-600",
      "bg-blue-100 text-blue-600",
      "bg-orange-100 text-orange-600",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++)
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "application":
        return FileText;
      case "message":
        return MessageCircle;
      case "bookmark":
        return Bookmark;
      case "counselling":
        return CalendarCheck;
      case "scholarship":
        return GraduationCap;
      default:
        return Activity;
    }
  };

  const getActivityIconBg = (type: string) => {
    switch (type) {
      case "application":
        return "bg-blue-50 text-blue-600";
      case "message":
        return "bg-green-50 text-green-600";
      case "bookmark":
        return "bg-purple-50 text-purple-600";
      case "counselling":
        return "bg-yellow-50 text-yellow-600";
      case "scholarship":
        return "bg-red-50 text-red-600";
      default:
        return "bg-gray-50 text-gray-500";
    }
  };

  if (loading) {
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <div className="flex items-center text-sm text-gray-500 mt-2 sm:mt-0 gap-2">
            <span>Dashboard</span>
            <span>-</span>
            <span className="text-gray-800 font-medium">Overview</span>
          </div>
        </div>
        <SkeletonStatsGrid />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-2 text-red-500">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const firstName = user?.first_name || "Student";
  const profilePct = Math.max(0, Math.min(100, stats?.profile_completion ?? 0));
  const nextSession = upcomingSessions[0];

  const statCards = [
    {
      title: "Active Applications",
      value: stats?.applications_submitted ?? 0,
      note: stats?.applications_submitted
        ? "Across colleges and scholarships"
        : "No applications yet",
      href: "/user/dashboard/applications",
      icon: FileText,
      tone: "bg-[#EEF3FF] text-[#2563EB]",
    },
    {
      title: "Saved Scholarships",
      value: stats?.saved_scholarships ?? 0,
      note: stats?.saved_scholarships
        ? "Bookmarked for later"
        : "No saved scholarships",
      href: "/user/dashboard/bookmarks",
      icon: Bookmark,
      tone: "bg-[#EAF7EE] text-[#16A34A]",
    },
    {
      title: "Upcoming Sessions",
      value: upcomingSessions.length,
      note: nextSession
        ? `Next: ${new Date(`${nextSession.session_date}T00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}${nextSession.session_time ? `, ${nextSession.session_time}` : ""}`
        : "Book a counselling session",
      href: "/user/dashboard/counselling",
      icon: Users,
      tone: "bg-[#F4ECFE] text-[#9333EA]",
    },
    {
      title: "New Messages",
      value: stats?.unread_messages ?? 0,
      note: stats?.unread_messages ? "Unread conversations" : "No new messages",
      href: "/user/dashboard/chat",
      icon: MessageCircle,
      tone: "bg-[#FEF5E7] text-[#D97706]",
    },
    {
      title: "Upcoming Deadlines",
      value: stats?.upcoming_deadlines ?? 0,
      note: stats?.upcoming_deadlines
        ? "Check your calendar"
        : "No upcoming deadlines",
      href: "/user/dashboard/calendar",
      icon: Clock,
      tone: "bg-[#FDECEC] text-[#DC2626]",
    },
    {
      title: "Bookmarked Resources",
      value: stats?.saved_resources ?? 0,
      note: stats?.saved_resources
        ? "Across study resources"
        : "Nothing bookmarked yet",
      href: "/user/dashboard/bookmarks",
      icon: BookOpenCheck,
      tone: "bg-[#EEF1FE] text-[#1D4ED8]",
    },
  ];

  const CARD = "rounded-2xl border border-[#E4E7F2] bg-white";
  const ROW =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left no-underline transition-colors hover:bg-[#F6F7FB] focus-visible:outline-2 focus-visible:outline-[#2563EB]";

  return (
    <div className="mt-4 text-[#0B1035]">
      {deletionInfo?.scheduled_deletion_at && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">
                Your account is queued for deletion
              </p>
              <p className="text-xs text-amber-600 mt-0.5">
                Scheduled for {deletionInfo.scheduled_deletion_at}
                {deletionInfo.days_remaining !== undefined && (
                  <>
                    {" "}
                    · {deletionInfo.days_remaining} day
                    {deletionInfo.days_remaining !== 1 ? "s" : ""} remaining
                  </>
                )}
              </p>
            </div>
          </div>
          <a
            href="/user/dashboard/settings"
            className="px-4 py-2 bg-amber-600 text-white rounded-md text-sm font-semibold hover:bg-amber-700 transition-colors shrink-0"
          >
            Cancel in Settings
          </a>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-2/3 xl:w-8/12 flex flex-col gap-6">
          {/* Hero */}
          <section className="relative flex min-h-[210px] items-center overflow-hidden rounded-2xl bg-brand-blue">
            <div className="absolute -right-[100px] top-1/2 h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-white/40 pointer-events-none" />
            <div className="absolute bottom-0 right-4 h-[200px] w-[260px] pointer-events-none">
              <img src="/hello.svg" alt="" className="h-full w-full object-contain" />
            </div>
            <div className="relative z-10 flex w-full flex-col items-start px-6 py-6 md:max-w-[62%] md:px-10">
              <div className="mb-4 flex items-center gap-2 rounded-full bg-white/50 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur-sm">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {formattedDate} {formattedTime}
                </span>
              </div>
              <h1 className="m-0 mb-1 text-xl font-bold leading-tight tracking-wide text-white md:text-2xl">
                {getGreeting()}, {firstName}<VerifiedBadge userId={user?.id} /> 👋
              </h1>
              <p className="m-0 mb-5 text-sm font-medium text-[#cbd0fa]">
                Your journey to success starts here.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/find-college"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-brand-blue no-underline hover:bg-[#EEF0F8]"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Apply to a college
                </Link>
                <Link
                  href="/user/dashboard/counselling"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-white/60 bg-white/10 px-4 text-sm font-semibold text-white no-underline hover:bg-white/20"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  Book counselling
                </Link>
              </div>
            </div>
          </section>

          {/* Overview stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className={`${CARD} flex flex-col justify-between gap-2 p-5 no-underline transition-[box-shadow,border-color] hover:border-[#C9CEFF] hover:shadow-[0_6px_18px_rgba(11,16,53,0.08)] focus-visible:outline-2 focus-visible:outline-[#2563EB]`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.tone}`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-xs font-medium text-[#5B6178]">
                        {card.title}
                      </span>
                      <span className="text-xl font-bold text-[#0B1035]">
                        {card.value}
                      </span>
                    </span>
                  </span>
                  <span className="text-xs text-[#5B6178]">{card.note}</span>
                </Link>
              );
            })}
          </div>

          {/* Coming up */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-lg font-bold">Coming up</h2>
              <Link
                href="/user/dashboard/calendar"
                className="text-sm font-semibold text-[#2563EB] no-underline hover:underline"
              >
                Calendar
              </Link>
            </div>
            {comingUp.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#5B6178]">
                Nothing coming up. Add deadlines and study plans to your calendar.
              </p>
            ) : (
              <div className="flex flex-col">
                {comingUp.map((item) => (
                  <Link key={item.key} href={item.href} className={ROW}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#2563EB]">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">
                        {item.title}
                      </span>
                      <span className="text-xs text-[#5B6178]">
                        {item.kind} ·{" "}
                        {item.when.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        {timeOf(item.when.toISOString())}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#F6F7FB] px-2.5 py-1 text-xs font-semibold text-[#2E3450]">
                      {daysLeft(item.when)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Study progress */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-lg font-bold">Study progress</h2>
              <Link
                href="/study-resources/mock-test"
                className="text-sm font-semibold text-[#2563EB] no-underline hover:underline"
              >
                Mock tests
              </Link>
            </div>
            {progress && progress.taken > 0 ? (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-[#5B6178]">Mock test average</span>
                    <strong>{progress.average_percent}%</strong>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-[#E4E7F2]"
                    role="progressbar"
                    aria-valuenow={progress.average_percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Mock test average"
                  >
                    <div
                      className="h-full rounded-full bg-[#16A34A]"
                      style={{ width: `${progress.average_percent}%` }}
                    />
                  </div>
                  {progress.last && (
                    <span className="mt-1.5 block text-xs text-[#5B6178]">
                      Last: {progress.last.title} · {progress.last.percent}%
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/study-resources/mock-test"
                    className="flex flex-col rounded-xl bg-[#F6F7FB] p-3 no-underline hover:bg-[#EEF0F8]"
                  >
                    <strong className="text-xl text-[#0B1035]">{progress.taken}</strong>
                    <span className="text-xs text-[#5B6178]">Tests taken</span>
                  </Link>
                  <Link
                    href="/user/dashboard/bookmarks"
                    className="flex flex-col rounded-xl bg-[#F6F7FB] p-3 no-underline hover:bg-[#EEF0F8]"
                  >
                    <strong className="text-xl text-[#0B1035]">
                      {stats?.saved_resources ?? 0}
                    </strong>
                    <span className="text-xs text-[#5B6178]">Bookmarks</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <BookOpenCheck className="h-10 w-10 text-gray-300" aria-hidden="true" />
                <span className="text-sm text-[#5B6178]">
                  You haven&apos;t taken a mock test yet.
                </span>
                <Link
                  href="/study-resources/mock-test"
                  className="inline-flex h-11 items-center rounded-[10px] bg-brand-blue px-5 text-sm font-semibold text-white no-underline hover:opacity-90"
                >
                  Take a mock test
                </Link>
              </div>
            )}
          </section>

          {/* Recent applications */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-lg font-bold">Recent Applications</h2>
              <Link
                href="/user/dashboard/applications"
                className="text-sm font-semibold text-[#2563EB] no-underline hover:underline"
              >
                View All
              </Link>
            </div>
            {recentApps.length > 0 ? (
              <div className="flex flex-col">
                {recentApps.slice(0, 3).map((app, idx) => (
                  <Link
                    key={app.id || idx}
                    href="/user/dashboard/applications"
                    className={ROW}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${getInitialBg(app.institution)}`}
                    >
                      {getCollegeInitial(app.institution)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">
                        {app.institution || "Unknown College"}
                      </span>
                      <span className="truncate text-xs text-[#5B6178]">
                        {app.program || "N/A"} ·{" "}
                        {new Date(app.updated_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(app.status)}`}
                    >
                      {app.status}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <FileText className="h-10 w-10 text-gray-300" aria-hidden="true" />
                <span className="text-sm font-medium text-[#5B6178]">
                  No applications yet
                </span>
                <Link
                  href="/find-college"
                  className="inline-flex h-11 items-center rounded-[10px] bg-brand-blue px-5 text-sm font-semibold text-white no-underline hover:opacity-90"
                >
                  Start an application
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="w-full lg:w-1/3 xl:w-4/12 flex flex-col gap-6">
          {profilePct < 100 && (
            <section className={`${CARD} p-5`}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="m-0 text-lg font-bold">Complete your profile</h2>
                  <span className="text-xs text-[#5B6178]">
                    Colleges need it before you apply.
                  </span>
                </div>
                <span className="text-sm font-bold text-[#2563EB]">{profilePct}%</span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[#E4E7F2]"
                role="progressbar"
                aria-valuenow={profilePct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completion"
              >
                <div
                  className="h-full rounded-full bg-[#2563EB]"
                  style={{ width: `${profilePct}%` }}
                />
              </div>
              <div className="mt-3 flex flex-col">
                {(stats?.profile_steps ?? [])
                  .filter((step) => !step.done)
                  .slice(0, 4)
                  .map((step) => (
                    <Link
                      key={step.key}
                      href="/user/dashboard/profile"
                      className={ROW}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#2563EB]">
                        <UserCircle className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="flex-1 text-sm font-semibold">
                        {step.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#5B6178]" aria-hidden="true" />
                    </Link>
                  ))}
              </div>
            </section>
          )}

          {/* Calendar */}
          <section className={`${CARD} p-5`}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="m-0 text-lg font-bold">Calendar</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6178] hover:bg-[#EEF0F8]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  aria-live="polite"
                  className="w-32 text-center text-sm font-semibold"
                >
                  {monthLabel}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6178] hover:bg-[#EEF0F8]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div role="grid" aria-label={monthLabel} className="grid grid-cols-7 gap-1">
              {weekDays.map((d) => (
                <span
                  key={d}
                  role="columnheader"
                  className="py-2 text-center text-xs font-semibold text-[#8A90A8]"
                >
                  {d}
                </span>
              ))}
              {calendarCells.map((date, i) => {
                if (!date) return <span key={`b${i}`} />;
                const key = ymd(date);
                const isToday = key === todayKey;
                const isSelected = key === selectedKey;
                return (
                  <span key={key} className="flex justify-center">
                    <button
                      type="button"
                      role="gridcell"
                      aria-selected={isSelected}
                      aria-label={date.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                      onClick={() => setSelectedDay(date)}
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full text-sm ${
                        isToday
                          ? "bg-[#2563EB] font-semibold text-white"
                          : isSelected
                            ? "bg-[#EEF3FF] font-semibold text-[#2563EB]"
                            : "text-[#2E3450] hover:bg-[#EEF0F8]"
                      }`}
                    >
                      {date.getDate()}
                      {eventDays.has(key) && (
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${isToday ? "bg-white" : "bg-[#2563EB]"}`}
                        />
                      )}
                    </button>
                  </span>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-[#E4E7F2] pt-3 text-sm text-[#5B6178]">
              <CalendarDays className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>{selectedKey === todayKey ? "Today" : "Selected"}:</span>
              <strong className="text-[#0B1035]">
                {selectedDay.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </strong>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {dayEvents.length === 0 ? (
                <span className="text-sm text-[#5B6178]">Nothing planned for this day.</span>
              ) : (
                dayEvents.map((e) => (
                  <Link
                    key={e.id}
                    href="/user/dashboard/calendar"
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#F6F7FB] px-3 py-2 text-sm no-underline"
                  >
                    <span className="truncate font-semibold text-[#0B1035]">{e.title}</span>
                    <span className="shrink-0 text-xs text-[#5B6178]">{timeOf(e.start_date)}</span>
                  </Link>
                ))
              )}
              <div className="flex gap-2 pt-1">
                <Link
                  href="/user/dashboard/calendar"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#CDD2E4] text-sm font-semibold text-[#0B1035] no-underline hover:bg-[#EEF0F8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add event
                </Link>
                <Link
                  href="/user/dashboard/calendar"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-[#CDD2E4] text-sm font-semibold text-[#0B1035] no-underline hover:bg-[#EEF0F8]"
                >
                  Open calendar
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Activities */}
          <section className={`${CARD} p-5`}>
            <div className="mb-3">
              <h2 className="m-0 text-lg font-bold">Recent Activities</h2>
              <span className="text-xs text-[#5B6178]">Latest updates and actions</span>
            </div>
            {activities.length > 0 ? (
              <div className="flex flex-col gap-1">
                {activities.slice(0, 5).map((a, idx) => {
                  const Icon = getActivityIcon(a.category);
                  return (
                    <Link
                      key={a.id || idx}
                      href="/user/dashboard/notifications"
                      className={ROW}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${getActivityIconBg(a.category)}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-semibold">{a.title}</span>
                        <span className="text-xs text-[#5B6178]">
                          {a.body} • {timeAgo(a.created_at)}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center">
                <Activity className="mx-auto mb-3 h-10 w-10 text-gray-300" aria-hidden="true" />
                <p className="m-0 text-sm font-medium text-[#5B6178]">No activities yet</p>
              </div>
            )}
          </section>

          {/* Contact */}
          <section className={`${CARD} p-5`}>
            <h3 className="m-0 mb-3 text-base font-bold">Contact Studsphere</h3>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#2563EB]">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span className="text-xs text-[#5B6178]">Phone</span>
                  <span>
                    <a href="tel:+9779712006861" className="font-semibold text-[#0B1035] no-underline hover:underline">
                      +977 971-2006861
                    </a>
                    ,{" "}
                    <a href="tel:+9779712006863" className="font-semibold text-[#0B1035] no-underline hover:underline">
                      +977 971-2006863
                    </a>
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] text-[#DC2626]">
                  <AtSign className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span className="text-xs text-[#5B6178]">Email</span>
                  <a href="mailto:support@studsphere.com" className="font-semibold text-[#0B1035] no-underline hover:underline">
                    support@studsphere.com
                  </a>
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { label: "Facebook", href: "https://www.facebook.com/share/1CEcyRH9ZZ/" },
                  { label: "Instagram", href: "https://www.instagram.com/stud.sphere" },
                  { label: "TikTok", href: "https://www.tiktok.com/@stud.sphere" },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-lg border border-[#E4E7F2] px-3 text-xs font-semibold text-[#2E3450] no-underline hover:bg-[#EEF0F8]"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
              <a
                href="https://wa.me/9779800000000"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#25D366] text-sm font-semibold text-white no-underline hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Join WhatsApp Community
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
