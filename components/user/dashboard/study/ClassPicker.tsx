"use client";

import { CLASS_OPTIONS } from "@/services/studyClassApi";
import { field } from "@/components/user/dashboard/posts/postHelpers";

/** The "My class" select shared by the Study Resources pages. */
export default function ClassPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (label: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#2E3450]">
      My class
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${field} h-11 w-auto min-w-[210px] pr-8 text-sm`}
      >
        <option value="">Not set</option>
        {CLASS_OPTIONS.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
