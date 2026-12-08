import React from "react";
import { Star } from "lucide-react";

/** A read-only row of five stars, filled to the nearest half. */
export function StarRow({
  value,
  size = 14,
  className = "",
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = value >= n - 0.25 ? "full" : value >= n - 0.75 ? "half" : "none";
        return (
          <span key={n} className="relative inline-flex" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-[#CDD2E4]" fill="currentColor" strokeWidth={0} />
            {fill !== "none" && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: fill === "half" ? "50%" : "100%" }}
              >
                <Star size={size} className="text-[#F59E0B]" fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** "4.8 (237)", or an invitation when nothing has rated it yet. */
export function ratingText(rating: number | undefined, count: number | undefined): string {
  if (!count || !rating) return "";
  return `${rating.toFixed(1)} (${count})`;
}
