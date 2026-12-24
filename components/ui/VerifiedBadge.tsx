"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const TTL = 60_000;

let cache: Promise<Set<number>> | null = null;
let at = 0;

/** One shared request for every badge on the page, refreshed after a minute. */
function verifiedIds() {
  if (!cache || Date.now() - at > TTL) {
    at = Date.now();
    // Chained, so a failure to even start the request is caught too.
    cache = Promise.resolve()
      .then(() => fetch(`${API}/api/v1/verified-students`, { cache: "no-store" }))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("unavailable"))))
      .then((body) => new Set<number>(body.data ?? []))
      .catch(() => {
        cache = null;
        return new Set<number>();
      });
  }
  return cache;
}

export function Tick({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="Verified student" className={`ml-1 inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em] text-[#1D9BF0] ${className}`}>
      <title>Verified student</title>
      <path fill="currentColor" d="m12 1 2.7 2.3 3.5-.3.9 3.4 3 1.9L20.700 11.600l1.4 3.3-3 1.9-.9 3.4-3.5-.3L12 22.2l-2.700-2.3-3.500.3-.9-3.4-3-1.9 1.4-3.300-1.400-3.300 3-1.900.9-3.4 3.500.3z" />
      <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="m8 11.800 2.700 2.700L16.200 9" />
    </svg>
  );
}

/** The blue tick after a student's name. Renders nothing for anyone else. */
export default function VerifiedBadge({ userId, className }: { userId?: number | string | null; className?: string }) {
  const [on, setOn] = useState(false);
  const id = Number(userId) || 0;
  useEffect(() => {
    if (!id) return;
    let live = true;
    void verifiedIds().then((ids) => live && setOn(ids.has(id)));
    return () => {
      live = false;
    };
  }, [id]);
  return on && id ? <Tick className={className} /> : null;
}
