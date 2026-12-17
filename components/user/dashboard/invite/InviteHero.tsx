import { Skeleton } from "@/components/ui/Skeleton";
import { CAP_REACHED, HOLD_RULE, capLine, monthlyCap } from "@/components/coins/referralView";
import type { ReferralSummary } from "@/services/coinsApi";

interface InviteHeroProps {
  summary: ReferralSummary;
  /** null while the invite list is loading or could not be read. */
  sent: number | null;
  sentLoading: boolean;
  joined: number;
}

export default function InviteHero({ summary, sent, sentLoading, joined }: InviteHeroProps) {
  const cap = monthlyCap(summary.stats);
  const tiles = [
    {
      label: "Invites sent",
      value: sentLoading ? <Skeleton className="my-1.5 h-5 w-8" /> : (sent ?? "–"),
    },
    { label: "Friends joined", value: joined },
    { label: "Coins earned", value: summary.stats.coins_earned_total },
  ];

  return (
    <section className="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-2xl bg-[#0000F0] px-5 py-6 text-white sm:px-[30px] sm:py-[26px]">
      <div aria-hidden="true" className="absolute -right-[60px] -top-[100px] h-[340px] w-[340px] rounded-full bg-[#5B5BFA]" />
      <div className="relative flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
        <h2 className="text-[22px] font-bold sm:text-2xl">Invite friends, earn coins</h2>
        <p className="text-[15px] leading-[1.55] text-[#E3E6FF]">
          Share your link or invite friends by email. {HOLD_RULE}
        </p>
        {cap && (
          <p className="text-[13px] font-semibold text-white">
            {cap.remaining === 0 ? CAP_REACHED : capLine(cap.used, cap.cap)}
          </p>
        )}
        {summary.qualificationNotice && (
          <p className="text-[13px] leading-normal text-[#E3E6FF]">{summary.qualificationNotice}</p>
        )}
      </div>
      <dl className="relative grid w-full grid-cols-3 gap-2 sm:w-auto sm:gap-3">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex min-w-0 flex-col-reverse justify-end rounded-xl bg-white/15 px-2.5 py-3 sm:min-w-[96px] sm:px-[14px]"
          >
            <dt className="text-xs text-[#E3E6FF]">{tile.label}</dt>
            <dd className="break-words text-xl font-extrabold sm:text-2xl">{tile.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
