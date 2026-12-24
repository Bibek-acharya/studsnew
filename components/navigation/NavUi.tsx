import React from "react";
import Link from "next/link";
import type { NavSection } from "./types";

export const DesktopDropdown: React.FC<{
  label: string;
  children: React.ReactNode;
  alignRight?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  isActive?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}> = ({ label, children, alignRight = false, isOpen, onToggle, isActive = false, onMouseEnter, onMouseLeave }) => (
  <div
    className="menu-anchor relative font-semibold h-full shrink-0"
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
  >
    <button
      type="button"
      onClick={onToggle}
      className={`nav-link flex h-full items-center gap-1 ${isActive ? "nav-link-active" : ""}`}
    >
      <span>{label}</span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`transition-transform duration-200 ${isOpen || isActive ? "rotate-180 text-[#0000ff]" : "text-gray-400"}`}
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <div
      className={`absolute top-11 sm:top-11.5 z-[200] mt-1 transition-all duration-200 ${isOpen ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"} ${
        alignRight ? "right-0" : "left-0"
      }`}
    >
      <div className="relative w-96 lg:w-110 whitespace-normal rounded-md border border-gray-100 bg-white p-2.5 sm:p-3 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)]">
        <div
          className={`absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-gray-100 bg-white ${
            alignRight ? "right-6" : "left-6"
          }`}
        ></div>
        <div className="relative z-10 flex max-h-[calc(100vh-13rem)] flex-col gap-1 overflow-y-auto whitespace-normal">
          {children}
        </div>
      </div>
    </div>
  </div>
);

export const DropdownCard: React.FC<
  NavSection["items"][number] & { onClick: () => void }
> = ({ title, desc, href, icon: Icon, color, onClick }) => (
  <Link
    href={href}
    onClick={onClick}
    {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
    className="flex min-w-0 items-start gap-4 whitespace-normal rounded-lg p-3 text-left transition-colors hover:bg-blue-50/60"
  >
    <span className={`flex h-12 w-12 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-[14px] bg-[#F4F5F7] ${color}`}>
      <Icon size={24} aria-hidden="true" />
    </span>
    <span className="flex min-w-0 flex-col gap-0.5 pt-1">
      <span className="text-[15px] lg:text-[17px] font-bold text-[#0B1035]">{title}</span>
      <span className="text-[13px] lg:text-[14.5px] font-normal leading-normal text-[#5B6178]">{desc}</span>
    </span>
  </Link>
);
