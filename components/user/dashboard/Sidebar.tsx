"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useStudentNotifications } from "./notifications-context";
import { NOTIFICATIONS_HREF } from "./notifications/notificationHelpers";
import {
  LayoutDashboard,
  MessageSquare,
  Calendar,
  FileText,
  Users,
  User,
  Bookmark,
  Star,
  Bell,
  Coins,
  UserPlus,
  Settings,
  BadgeQuestionMark,
  LogOut,
  X,
  PenSquare,
  GraduationCap,
  ChevronDown,
} from "lucide-react";
import { STUDY_NAV } from "./study/studyKinds";

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  onLogoutClick: () => void;
}

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  onLogoutClick,
}: SidebarProps) {
  const pathname = usePathname();
  const [unreadMessages, setUnreadMessages] = useState(0);
  // null = follow the route (open on a Study Resources page); a click overrides.
  const [studyOpenChoice, setStudyOpenChoice] = useState<boolean | null>(null);
  // Same hook instance the header bell reads — badge and bell agree.
  const { unreadCount: unreadNotifications } = useStudentNotifications();

  useEffect(() => {
    const handler = (e: Event) => {
      setUnreadMessages((e as CustomEvent).detail);
    };
    window.addEventListener("messaging-unread-changed", handler);
    return () => window.removeEventListener("messaging-unread-changed", handler);
  }, []);

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      href: "/user/dashboard",
    },
    {
      id: "messages",
      label: "Message/Inquiry",
      icon: MessageSquare,
      href: "/user/dashboard/chat",
      badge: unreadMessages > 0 ? String(unreadMessages) : undefined,
    },
    {
      id: "calendar",
      label: "My Calendar",
      icon: Calendar,
      href: "/user/dashboard/calendar",
    },
    {
      id: "applications",
      label: "My Applications",
      icon: FileText,
      href: "/user/dashboard/applications",
    },
    {
      id: "counselling",
      label: "Counselling",
      icon: Users,
      href: "/user/dashboard/counselling",
    },
    {
      id: "profile",
      label: "My Profile",
      icon: User,
      href: "/user/dashboard/profile",
    },
    {
      // 06 §12. Above Bookmarks because a balance is a thing a student checks,
      // and a sidebar that buries it under nine other items is why the header
      // chip has to exist at all.
      id: "coins",
      label: "Coins",
      icon: Coins,
      href: "/user/dashboard/coins",
    },
    {
      // Directly under Coins, because this is the Coins surface's own earn
      // route and a student who has just read their balance is the one most
      // likely to want it. The same argument as the entry above: a page that
      // exists and that no nav item points at is a dead end, which is the
      // failure the anti-dead-end link was fixed for.
      id: "referral",
      label: "Invite a friend",
      icon: UserPlus,
      href: "/user/dashboard/referral",
    },
    {
      id: "bookmarks",
      label: "Bookmarks",
      icon: Bookmark,
      href: "/user/dashboard/bookmarks",
    },
    {
      id: "reviews",
      label: "My Reviews",
      icon: Star,
      href: "/user/dashboard/reviews",
    },
    {
      id: "my-posts",
      label: "My Posts",
      icon: PenSquare,
      href: "/user/dashboard/my-posts",
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
      href: NOTIFICATIONS_HREF,
      badge: unreadNotifications > 0 ? String(unreadNotifications) : undefined,
    },
    {
      id: "faq",
      label: "Help & Support",
      icon: BadgeQuestionMark,
      href: "/user/dashboard/faq",
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
      href: "/user/dashboard/settings",
    },
  ];

  const studyActive = STUDY_NAV.some((n) => pathname.startsWith(n.href));
  const studyOpen = studyOpenChoice ?? studyActive;

  const isActive = (href: string) => {
    if (href === "/user/dashboard") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          id="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/20 z-40 lg:hidden cursor-pointer transition-opacity duration-300"
        ></div>
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 h-full`}
      >
        {/* Logo Area */}
        <div className="h-16 flex items-center px-6 border-b border-gray-200 shrink-0">
          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center"
          >
            <Image
              src="/studsphere.png"
              alt="StudSphere"
              width={160}
              height={40}
              className="h-10 w-auto"
            />
          </Link>
          <button
            id="close-sidebar"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 no-scrollbar">
          {navItems.map((item, index) => {
            const active = isActive(item.href);
            const Icon = item.icon;

            return (
              <Fragment key={item.id}>
              <Link
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`w-full flex items-center justify-between px-4 py-3 mb-1 rounded-md transition-colors duration-200 ${
                  active
                    ? "bg-brand-blue text-white"
                    : "text-gray-600 hover:bg-blue-50 hover:text-brand-blue"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                      active
                        ? "bg-white text-brand-blue"
                        : "bg-brand-blue text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
              {index === 0 && (
                <div className="mb-1">
                  <button
                    type="button"
                    aria-expanded={studyOpen}
                    aria-controls="study-resources-group"
                    onClick={() => setStudyOpenChoice(!studyOpen)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-md transition-colors duration-200 ${
                      studyActive && !studyOpen
                        ? "bg-blue-50 text-brand-blue"
                        : "text-gray-600 hover:bg-blue-50 hover:text-brand-blue"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <GraduationCap className="w-5 h-5" />
                      <span className="font-medium text-sm">Study Resources</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${studyOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {studyOpen && (
                    <div
                      id="study-resources-group"
                      role="group"
                      aria-label="Study resources"
                      className="ml-6 mt-1 space-y-0.5 border-l-2 border-gray-200 pl-2.5"
                    >
                      {STUDY_NAV.map((n) => {
                        const on = pathname.startsWith(n.href);
                        return (
                          <Link
                            key={n.id}
                            href={n.href}
                            aria-current={on ? "page" : undefined}
                            onClick={() => setSidebarOpen(false)}
                            className={`flex h-10 items-center rounded-md px-3 text-sm transition-colors ${
                              on
                                ? "bg-brand-blue font-semibold text-white"
                                : "text-gray-600 hover:bg-blue-50 hover:text-brand-blue"
                            }`}
                          >
                            {n.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              </Fragment>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-200 shrink-0">
          <button
            type="button"
            onClick={onLogoutClick}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-md transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium text-sm">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
