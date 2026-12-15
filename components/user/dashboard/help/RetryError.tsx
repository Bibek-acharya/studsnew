"use client";

import { AlertCircle } from "lucide-react";
import { btnGhost } from "./helpStyles";

export default function RetryError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-6 text-center">
      <span className="flex items-center gap-2 text-sm font-medium text-[#B91C1C]">
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <button type="button" onClick={onRetry} className={`${btnGhost} h-10`}>
        Try again
      </button>
    </div>
  );
}
