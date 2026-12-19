export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const monthDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

function relativeDay(d: Date, now: Date): string | null {
  if (sameDay(d, now)) return "Today";
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return sameDay(d, yesterday) ? "Yesterday" : null;
}

/** Divider above a day's messages: "Today", "Yesterday", "Dec 3" or "Dec 3, 2025". */
export function dayLabel(d: Date, now: Date = new Date()): string {
  const rel = relativeDay(d, now);
  if (rel) return rel;
  return d.getFullYear() === now.getFullYear() ? monthDay(d) : `${monthDay(d)}, ${d.getFullYear()}`;
}

/** Timestamp in the conversation list: clock time today, otherwise the day. */
export function listTime(d: Date | null, now: Date = new Date()): string {
  if (!d) return "";
  if (sameDay(d, now)) return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const rel = relativeDay(d, now);
  return rel ?? monthDay(d);
}
