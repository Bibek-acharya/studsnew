const ymd = (d: Date, timeZone?: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** True once the whole deadline day has passed in Nepal. Unreadable deadlines are never closed. */
export function isAdmissionClosed(deadline?: string, now: Date = new Date()): boolean {
  const text = (deadline || "").trim();
  const iso = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  let day: string;
  if (iso) {
    day = `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  } else {
    const parsed = new Date(text);
    // A year is required: "June 30" would otherwise parse as 2001.
    if (!/\d{4}/.test(text) || isNaN(parsed.getTime())) return false;
    day = ymd(parsed);
  }
  return day < ymd(now, "Asia/Kathmandu");
}

/** Newest first by date; among equal dates the later-added item wins. */
export function newestFirst<T extends { date?: string }>(items: T[]): T[] {
  return [...items].reverse().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
