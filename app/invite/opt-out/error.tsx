"use client";

export default function OptOutError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm text-gray-600">This page didn’t load. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="h-11 rounded-[10px] border border-[#CDD2E4] bg-white px-[18px] text-sm font-semibold text-[#0B1035]"
      >
        Try again
      </button>
    </div>
  );
}
