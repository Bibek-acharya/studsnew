"use client";

import { useState } from "react";

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");

/** The logo, or the college's initials when it has none or it fails to load. */
export default function CollegeLogo({
  src, name, className, initialsClassName = className,
}: {
  src: string;
  name: string;
  className: string;
  initialsClassName?: string;
}) {
  const [failed, setFailed] = useState("");
  if (src && failed !== src) {
    // eslint-disable-next-line @next/next/no-img-element -- college logos come from any host
    return <img src={src} alt="" onError={() => setFailed(src)} className={`shrink-0 object-contain ${className}`} />;
  }
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-[10px] bg-[#f3f4f6] font-bold text-brand-blue ${initialsClassName}`}>
      {initials(name)}
    </span>
  );
}
