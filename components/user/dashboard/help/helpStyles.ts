// Tailwind class strings shared by the Help & Support components (tokens from the design artifact).

const btnBase =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const btnPrimary = `${btnBase} bg-[#0000F0] text-white hover:bg-[#0000C8]`;
export const btnGhost = `${btnBase} border border-[#CDD2E4] bg-white text-[#0B1035] hover:bg-[#F6F7FB]`;
export const btnLink =
  "rounded py-1.5 text-sm font-semibold text-[#2563EB] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0]";

export const card = "rounded-[14px] border border-[#E4E7F2] bg-white";

export const fieldLabel = "text-sm font-semibold text-[#0B1035]";
export const fieldInput =
  "w-full rounded-[10px] border border-[#CDD2E4] bg-white px-[14px] text-[15px] text-[#0B1035] placeholder:text-[#8A90A8] focus:border-[#0000F0] focus:outline-none focus:ring-2 focus:ring-[#0000F0]/20 disabled:bg-[#F6F7FB]";
