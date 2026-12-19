import { useState } from "react";
import { Plus, Users } from "lucide-react";
import type { Community, PostTotals } from "@/services/myPostsApi";
import Avatar from "./Avatar";
import { btnPrimary, card } from "./postHelpers";

interface Props {
  name: string;
  image?: string;
  totals: PostTotals | null;
  communities: Community[];
  activeCommunity: number | null;
  busyCommunity: number | null;
  onCompose: () => void;
  onPick: (id: number) => void;
  onToggleJoin: (community: Community) => void;
}

function Row({ community, joined, active, busy, onPick, onToggle }: { community: Community; joined: boolean; active: boolean; busy: boolean; onPick: () => void; onToggle: () => void }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-[10px] p-1.5 ${active ? "bg-[#F3F4FF]" : ""}`}>
      <button type="button" onClick={onPick} aria-label={`Show my posts in ${community.name}`} aria-pressed={active} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EEF0FF] text-[#0000F0]">
          <Users className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-[#0B1035]">{community.name}</span>
          <span className="text-xs text-[#5B6178]">{community.members} {community.members === 1 ? "member" : "members"}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        disabled={busy}
        aria-label={`${joined ? "Leave" : "Join"} ${community.name}`}
        className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold disabled:opacity-45 ${joined ? "border border-[#E4E7F2] bg-white text-[#5B6178]" : "bg-[#0000F0] text-white"}`}
      >
        {joined ? "Leave" : "Join"}
      </button>
    </div>
  );
}

const SUGGESTED_PAGE = 6;

export default function SidePanel({ name, image, totals, communities, activeCommunity, busyCommunity, onCompose, onPick, onToggleJoin }: Props) {
  const [shown, setShown] = useState(SUGGESTED_PAGE);
  const joinable = communities.filter((c) => !c.isGeneral);
  const mine = joinable.filter((c) => c.isMember);
  const suggested = joinable.filter((c) => !c.isMember);
  const stats: Array<[string, number | undefined]> = [["Posts", totals?.posts], ["Upvotes", totals?.upvotes], ["Comments", totals?.comments]];
  const row = (c: Community, joined: boolean) => (
    <Row key={c.id} community={c} joined={joined} active={activeCommunity === c.id} busy={busyCommunity === c.id} onPick={() => onPick(c.id)} onToggle={() => onToggleJoin(c)} />
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-[18px] lg:w-[300px] lg:shrink-0">
      <section className={`${card} overflow-hidden`}>
        <div className="h-[72px] bg-gradient-to-br from-[#0000F0] to-[#5B5BFA]" />
        <div className="-mt-8 flex flex-col items-start gap-1.5 px-5 pb-5">
          <Avatar name={name} image={image} className="h-16 w-16 border-[3px] border-white text-xl" />
          <span className="text-[17px] font-bold text-[#0B1035]">{name}</span>
          <div className="mt-2 grid w-full grid-cols-3 gap-1.5 border-t border-[#EEF0F6] pt-3 text-center">
            {stats.map(([label, value]) => (
              <span key={label} className="flex flex-col">
                <strong className="text-lg">{value ?? "–"}</strong>
                <span className="text-xs text-[#5B6178]">{label}</span>
              </span>
            ))}
          </div>
          <button type="button" onClick={onCompose} className={`${btnPrimary} mt-2.5 w-full`}>
            <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
            Create a post
          </button>
        </div>
      </section>
      <section className={`${card} flex flex-col gap-1.5 p-[18px]`}>
        <h2 className="mb-1.5 text-base font-bold">My communities</h2>
        {mine.length === 0 && <span className="text-[13px] leading-normal text-[#5B6178]">Join a community below to post there and see it here.</span>}
        {mine.map((c) => row(c, true))}
      </section>
      <section className={`${card} flex flex-col gap-1.5 p-[18px]`}>
        <h2 className="mb-1.5 text-base font-bold">Suggested communities</h2>
        {suggested.length === 0 && <span className="text-[13px] leading-normal text-[#5B6178]">You’ve joined every community.</span>}
        {suggested.slice(0, shown).map((c) => row(c, false))}
        {suggested.length > shown && (
          <button type="button" aria-label="Load more communities" onClick={() => setShown((n) => n + SUGGESTED_PAGE)} className="mt-1 h-9 rounded-lg border border-[#E4E7F2] bg-white text-[13px] font-semibold text-[#0000F0] hover:bg-[#F6F7FB]">
            Load more
          </button>
        )}
      </section>
      <section className={`${card} flex flex-col gap-2 p-[18px]`}>
        <h2 className="text-base font-bold">Posting guidelines</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-normal text-[#5B6178]">
          <li>Be kind and help each other.</li>
          <li>No exam leaks or copied papers.</li>
          <li>Don’t share phone numbers or private details.</li>
        </ul>
      </section>
    </div>
  );
}
