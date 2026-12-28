import type { ComponentProps } from "react";
import { Banknote, Building2, Clock, GraduationCap, MapPin, Pencil } from "lucide-react";
import { Fact, MatchCard } from "@/components/college-recommender/CollegeCard";
import CollegeLogo from "@/components/compare-colleges/CollegeLogo";
import type { ScholarshipRecommendation } from "@/services/api";

const PARTS = [
  ["course", "Course"], ["marks", "Marks"], ["studies", "Studies"], ["about", "About you"], ["ready", "Ready"], ["time", "Time left"],
] as const;
export const scoresOf = ({ breakdown }: ScholarshipRecommendation) => PARTS.map(([key, label]) => [label, breakdown[key]] as const);

export const isSoon = ({ days_left }: ScholarshipRecommendation) => days_left !== null && days_left < 8;
export const daysLeft = (days: number) => (days < 1 ? "Last day today" : days === 1 ? "1 day left" : `${days} days left`);
export const awardOf = ({ award }: ScholarshipRecommendation) => award || "Not listed";

export const NEEDS = {
  entrance: "Entrance exam", interview: "Interview", essay: "Essay or study plan", english: "IELTS or TOEFL",
};
function needText({ needs }: ScholarshipRecommendation) {
  if (!needs.length) return "No exam listed";
  const first = NEEDS[needs[0]];
  if (needs.length > 2) return `${first} + ${needs.length - 1} more`;
  return needs.length === 2 ? `${first}, ${NEEDS[needs[1]].toLowerCase()}` : first;
}

const courseText = ({ courses, open_to_all }: ScholarshipRecommendation) =>
  open_to_all ? "All courses" : courses.length === 1 ? courses[0] : `${courses.length} courses`;

/** What stands out about the match, in one line. */
function noteOf({ reasons, fits }: ScholarshipRecommendation) {
  const checks = reasons.filter((reason) => !reason.ok);
  if (!checks.length) return "Fits everything you told us";
  return !fits || checks.length === 1 ? checks[0].text : `${checks.length} things to check`;
}

export const Monogram = ({ scholarship, className = "h-12 w-12 text-base" }: { scholarship: ScholarshipRecommendation; className?: string }) => (
  <CollegeLogo src="" name={scholarship.provider || scholarship.title} className={`rounded-full! ${className}`} />
);

export default function ScholarshipCard({ scholarship, onOpen, ...card }: {
  scholarship: ScholarshipRecommendation;
} & Pick<ComponentProps<typeof MatchCard>, "selected" | "selectable" | "bookmark" | "onSelect" | "onOpen">) {
  const { title, provider, place, deadline, score } = scholarship;
  // "Dec 29, 2026" is shown without the year, to fit half a card.
  const by = new Date(deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const clamp = (text: string) => <span className="line-clamp-2">{text}</span>;
  return (
    <MatchCard
      {...card}
      onOpen={onOpen}
      name={title}
      logo={<Monogram scholarship={scholarship} />}
      score={score}
      scores={scoresOf(scholarship)}
      note={
        <p className="mt-4 text-[15px] font-semibold leading-[22px] text-[#1f2937]">
          {noteOf(scholarship)}
          <button type="button" onClick={onOpen} aria-label={`Details of ${title}`} className="-my-2 ml-1 px-1.5 py-2 text-brand-blue hover:underline">Details</button>
        </p>
      }
      facts={
        <>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Fact icon={Building2} look="font-semibold text-brand-blue">{clamp(provider || "Provider not listed")}</Fact>
            <Fact icon={MapPin} look="text-[#4b5563]">{clamp(place)}</Fact>
          </div>
          <div className="mt-[18px] grid grid-cols-2 gap-x-3 gap-y-3.5 border-t border-[#eceef1] pt-[18px]">
            <Fact icon={Banknote}>{clamp(awardOf(scholarship))}</Fact>
            <Fact icon={Clock} look={isSoon(scholarship) ? "font-semibold text-[#b42318]" : undefined}>{deadline ? `By ${by}` : "No date listed"}</Fact>
            <Fact icon={GraduationCap}>{clamp(courseText(scholarship))}</Fact>
            <Fact icon={Pencil}>{needText(scholarship)}</Fact>
          </div>
        </>
      }
    />
  );
}
