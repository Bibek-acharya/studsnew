export const TOPICS = ["Choosing a course", "College selection", "Scholarships & funding", "Entrance exam preparation", "Studying abroad", "Something else"];

export const SLOTS = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

export const MODE_LABELS: Record<string, string> = { online: "Online", phone: "Phone", in_person: "In person" };

export function timeLabel(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** "10:00 AM – 10:45 AM" for a start time and a length in minutes. */
export function timeRange(hhmm: string, minutes: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const end = (Number(m[1]) * 60 + Number(m[2]) + minutes) % 1440;
  return `${timeLabel(hhmm)} – ${timeLabel(`${Math.floor(end / 60)}:${String(end % 60).padStart(2, "0")}`)}`;
}

/** Parts of a YYYY-MM-DD date, read as a calendar date with no timezone shift. */
export function dateParts(date: string) {
  const t = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  const fmt = (opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
  return { month: fmt({ month: "short" }).toUpperCase(), day: String(d.getUTCDate()), weekday: fmt({ weekday: "short" }), long: fmt({ weekday: "long", day: "numeric", month: "short" }) };
}

/** Today's date in Nepal as YYYY-MM-DD; bookings start from the day after. */
export function nepalToday(now = Date.now()): string {
  return new Date(now + (5 * 60 + 45) * 60000).toISOString().slice(0, 10);
}

export function dateError(date: string, today = nepalToday()): string {
  if (!date) return "";
  if (date <= today) return "Choose a date from tomorrow onwards.";
  if (new Date(`${date}T00:00:00Z`).getUTCDay() === 6) return "Sessions aren’t available on Saturdays. Choose another day.";
  return "";
}

export const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  pending: { label: "Awaiting confirmation", className: "bg-[#FEF3C7] text-[#B45309]" },
  confirmed: { label: "Confirmed", className: "bg-[#E7F6EC] text-[#15803D]" },
  approved: { label: "Confirmed", className: "bg-[#E7F6EC] text-[#15803D]" },
  completed: { label: "Completed", className: "bg-[#EEF3FF] text-[#2563EB]" },
  cancelled: { label: "Cancelled", className: "bg-[#F1F2F6] text-[#5B6178]" },
  declined: { label: "Declined", className: "bg-[#FDECEC] text-[#B91C1C]" },
  rejected: { label: "Declined", className: "bg-[#FDECEC] text-[#B91C1C]" },
};
