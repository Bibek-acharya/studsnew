import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";
import { btnPrimary } from "../help/helpStyles";
import type { EmptyCopy } from "./notificationHelpers";

export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul aria-busy="true" aria-label="Loading notifications" className="m-0 list-none p-0">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-start gap-[14px] border-b border-[#EEF0F6] px-5 py-4 last:border-b-0">
          <Skeleton className="h-[42px] w-[42px] shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-16" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Empty state from the design artifact: bell badge, title, copy and a way back to the dashboard. */
export function EmptyPanel({ copy }: { copy: EmptyCopy }) {
  return (
    <div className="flex flex-col items-center gap-[14px] px-6 pb-16 pt-14 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />
        </svg>
      </span>
      <h3 className="mt-2 text-[21px] font-bold text-[#0B1035]">{copy.title}</h3>
      <p className="m-0 max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">{copy.text}</p>
      <Link href="/user/dashboard" className={`${btnPrimary} mt-2 h-12 px-6`}>
        Go to dashboard
      </Link>
    </div>
  );
}
