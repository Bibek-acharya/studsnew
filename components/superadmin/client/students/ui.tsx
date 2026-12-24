import { getImageUrl } from "@/services/api";
import type { Student } from "@/services/studentAdminApi";
import { Tick } from "@/components/ui/VerifiedBadge";
import { fullName, STATUS_LABEL } from "./filters";

export const card = "rounded-2xl border border-[#E4E7F2] bg-white";
export const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-[#E4E7F2] bg-white px-3.5 text-sm font-semibold text-[#2E3450] hover:bg-[#F6F7FB] disabled:cursor-not-allowed disabled:opacity-45";
export const primary = `${btn} !border-[#0000F0] !bg-[#0000F0] !text-white hover:!bg-[#0000C8]`;
export const danger = `${btn} !text-[#B91C1C]`;
export const field = "h-11 w-full rounded-[10px] border border-[#CDD2E4] bg-white px-3 text-sm text-[#0B1035]";

const TONES: Record<string, string> = {
  green: "bg-[#E7F6EC] text-[#15803D]",
  amber: "bg-[#FEF3C7] text-[#92400E]",
  red: "bg-[#FDECEC] text-[#B91C1C]",
  grey: "bg-[#EEF0F6] text-[#5B6178]",
};

export function Pill({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
}

export const StatusPill = ({ status }: { status: string }) => (
  <Pill tone={status === "active" ? "green" : status === "suspended" ? "red" : "grey"}>{STATUS_LABEL[status] ?? status}</Pill>
);

export const day = (v: string | null | undefined) => (v ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never");

const AVATAR = ["bg-[#FDE8EF] text-[#BE185D]", "bg-[#F3E8FF] text-[#9333EA]", "bg-[#E3F5F0] text-[#0E7C66]", "bg-[#EEF3FF] text-[#2563EB]", "bg-[#EEF0F6] text-[#2E3450]"];

export function Avatar({ student, size = 40 }: { student: Student; size?: number }) {
  const style = { width: size, height: size };
  return student.image_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={getImageUrl(student.image_url)} alt="" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" style={style} className={`flex shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${AVATAR[student.id % AVATAR.length]}`}>
      {`${student.first_name[0] ?? ""}${student.last_name[0] ?? ""}`.toUpperCase()}
    </span>
  );
}

export const Name = ({ student }: { student: Student }) => (
  <>
    {fullName(student)}
    {student.verified && <Tick />}
  </>
);

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <section className={`${card} px-6 py-14 text-center`}>
      <h3 className="text-lg font-bold text-[#0B1035]">{title}</h3>
      <p className="mt-1 text-sm text-[#5B6178]">{text}</p>
    </section>
  );
}
