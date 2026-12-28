import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftRight, Award, Minus, Star, X } from "lucide-react";
import { entityPath } from "@/lib/seo/entityPath";
import CollegeLogo from "./CollegeLogo";
import type { CompareCollege } from "./compareData";
import type { Cell, Row, Section } from "./compareTables";

const LINE = "border-b border-[#e9ebef]";
const DIVIDER = "md:border-l md:border-l-[#e9ebef]";
const PAD = "px-3 md:px-6";

export const collegePath = (college: Pick<CompareCollege, "id" | "institutionId" | "name">) =>
  entityPath("/find-college", college.institutionId ? `inst_${college.institutionId}` : college.id, college.name);

function Bar({ percent }: { percent: number }) {
  return (
    <span aria-hidden="true" className="block h-2.5 min-w-0 rounded-r-[5px] bg-[#e9ebef] md:flex-1">
      <span className="block h-2.5 rounded-r-[5px] bg-brand-blue" style={{ width: `${percent}%` }} />
    </span>
  );
}

const Offered = () => <Award aria-hidden="true" className="mt-px h-5 w-[18px] shrink-0 text-brand-blue" />;
const Sub = ({ children }: { children: ReactNode }) => (
  <span className="mt-[3px] block text-sm leading-[21px] text-[#4b5563]">{children}</span>
);
const GoldStar = () => <Star aria-hidden="true" className="h-4 w-4 shrink-0 fill-[#f5b301] text-[#f5b301]" />;

export function CellView({ cell, college, onPhoto }: { cell: Cell; college: CompareCollege; onPhoto: (url: string, college: CompareCollege) => void }) {
  switch (cell.kind) {
    case "text": {
      const quiet = cell.look === "muted" || cell.look === "missing";
      return (
        <>
          <span className={`flex gap-2.5 text-[15px] leading-[22px] ${quiet ? "font-medium text-[#5b6472]" : "font-semibold text-[#111827]"}`}>
            {cell.look === "offered" && <Offered />}
            {cell.look === "missing" && <Minus aria-hidden="true" className="mt-px h-5 w-4 shrink-0 text-[#8a93a5]" />}
            <span>{cell.text}</span>
          </span>
          {cell.sub && <Sub>{cell.sub}</Sub>}
        </>
      );
    }
    case "bar":
      return (
        <>
          <span className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3.5">
            <strong className="flex md:min-w-[108px] shrink-0 items-center gap-2.5 text-[15px] font-semibold leading-[22px] text-[#111827]">
              {cell.star && <GoldStar />}
              {cell.text}
            </strong>
            <Bar percent={cell.percent} />
          </span>
          {cell.sub && <Sub>{cell.sub}</Sub>}
        </>
      );
    case "list":
      return (
        <ul className="flex flex-col gap-2">
          {cell.items.map((item) => (
            <li key={item} className="flex gap-2.5 text-[15px] leading-[22px] text-[#1f2937]">
              <Offered />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "stars":
      return (
        <span className="flex flex-col gap-2">
          {cell.counts.map((count, i) => {
            const percent = Math.round((count / cell.total) * 100);
            return (
              <span key={i} className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2 text-sm leading-5 text-[#4b5563] md:gap-3.5">
                <span className="flex justify-between">
                  {5 - i} {i === 4 ? "star" : "stars"}
                  <strong className="font-semibold text-[#111827]">{percent}%</strong>
                </span>
                <Bar percent={percent} />
              </span>
            );
          })}
        </span>
      );
    case "photos":
      return (
        <span className="grid grid-cols-2 gap-2.5">
          {cell.urls.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => onPhoto(url, college)}
              aria-label={`Open photo ${i + 1} from ${college.name}`}
              className="aspect-[8/5] overflow-hidden rounded-lg bg-[#e5e7eb]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- photos come from any host */}
              <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </span>
      );
    case "review": {
      const { rating, program, date, likes, dislikes } = cell.review;
      return (
        <>
          <span className="flex items-center gap-2.5 text-[15px] font-semibold leading-[22px] text-[#111827]">
            <GoldStar />
            {rating ? rating.toFixed(1) : "Not rated"}
          </span>
          <span className="block text-sm leading-[21px] text-[#5b6472]">
            {[program ? `${program} student` : "Student", date].filter(Boolean).join(", ")}
          </span>
          {likes && <span className="mt-2 block text-[15px] leading-[23px] text-[#1f2937]"><strong>Likes:</strong> {likes}</span>}
          {dislikes && <span className="mt-1 block text-[15px] leading-[23px] text-[#1f2937]"><strong>Dislikes:</strong> {dislikes}</span>}
        </>
      );
    }
    case "write-review":
      return (
        <Link href="/write-review" className="inline-flex min-h-[46px] items-center rounded-[10px] border border-brand-blue bg-white px-5 py-2 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4ff]">
          Write a review
        </Link>
      );
  }
}

/** A row's name: its own line above the cells on a phone, the first column from `md` up. */
function RowLabel({ row }: { row: Row }) {
  const Icon = row.icon;
  return (
    <span className="flex items-start gap-2.5">
      {Icon && <Icon aria-hidden="true" className="mt-px h-5 w-5 shrink-0 text-brand-blue" strokeWidth={1.8} />}
      <span className="min-w-0 flex-1">
        {row.label}
        {row.note && <span className="mt-[3px] block text-sm font-normal leading-[21px] text-[#4b5563]">{row.note}</span>}
      </span>
    </span>
  );
}

function TableRow({ row, span, children }: { row: Row; span: number; children: ReactNode }) {
  return (
    <>
      <tr className="md:hidden">
        <th scope="colgroup" colSpan={span} className={`${PAD} pt-3.5 text-left text-sm font-semibold leading-[21px] text-[#4b5563]`}>
          <RowLabel row={row} />
        </th>
      </tr>
      <tr>
        <th scope="row" className={`${PAD} ${LINE} hidden py-4 text-left align-top text-[15px] font-medium leading-[22px] text-[#4b5563] md:table-cell`}>
          <RowLabel row={row} />
        </th>
        {children}
      </tr>
    </>
  );
}

export default function CompareTable({
  colleges, sections, onSwap, onRemove, onAsk, onPhoto,
}: {
  colleges: CompareCollege[];
  sections: Section[];
  onSwap: (index: number) => void;
  onRemove: (index: number) => void;
  onAsk: (college: CompareCollege) => void;
  onPhoto: (url: string, college: CompareCollege) => void;
}) {
  const three = colleges.length > 2;
  const cellClass = `${PAD} ${LINE} ${DIVIDER} pb-3.5 pt-1.5 align-top [overflow-wrap:anywhere] md:py-4`;

  return (
    // The phone scroll box would trap the sticky header, so it exists only below `md`.
    <div className="rounded-xl border border-[#d5d9e2] max-md:overflow-x-auto">
      <table className={`w-full table-fixed border-separate border-spacing-0 ${three ? "max-md:min-w-[560px]" : ""}`}>
        <thead>
          <tr>
            <td className="hidden w-[24%] rounded-tl-xl border-b border-[#d5d9e2] bg-white md:sticky md:top-[57px] md:z-[5] md:table-cell" />
            {colleges.map((college, i) => (
              <th
                key={college.id}
                scope="col"
                className={`relative border-b border-[#d5d9e2] bg-white py-4 text-left align-top font-normal last:rounded-tr-xl md:sticky md:top-[57px] md:z-[5] ${PAD} ${DIVIDER}`}
              >
                <div className={`flex min-w-0 flex-col gap-2.5 ${three ? "" : "lg:flex-row lg:gap-[18px]"}`}>
                  <CollegeLogo
                    src={college.logo}
                    name={college.name}
                    className={`h-12 w-[72px] object-left ${three ? "md:h-14 md:w-[104px]" : "md:h-[72px] md:w-[104px]"}`}
                    initialsClassName="h-12 w-16 text-xl md:h-14"
                  />
                  <div className="min-w-0 flex-1">
                    <Link href={collegePath(college)} className="block text-[15px] font-bold leading-[1.35] text-[#111827] hover:text-brand-blue md:pr-8 md:text-lg">
                      {college.name}
                    </Link>
                    <p className="mt-0.5 text-sm leading-5 text-[#4b5563]">{college.location || "Location not listed"}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5 text-[#4b5563]">
                      <span className={`inline-flex items-center gap-[5px] rounded-md px-2 py-0.5 font-bold ${college.reviewCount ? "bg-[#1c7a4b] text-white" : "bg-[#e8eaef] text-[#374151]"}`}>
                        <Star aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                        {college.reviewCount ? college.rating.toFixed(1) : "New"}
                      </span>
                      {college.reviewCount
                        ? `${college.reviewCount} ${college.reviewCount === 1 ? "review" : "reviews"}`
                        : "No reviews yet"}
                    </p>
                  </div>
                </div>
                <div className="absolute right-0 top-2 flex flex-col md:right-2.5">
                  <button
                    type="button"
                    onClick={() => onSwap(i)}
                    aria-label={`Swap ${college.name} for another college`}
                    className="grid h-10 w-10 place-items-center rounded-lg text-[#4b5563] hover:bg-[#f3f4f6]"
                  >
                    <ArrowLeftRight aria-hidden="true" className="h-[18px] w-[18px]" />
                  </button>
                  {three && (
                    <button
                      type="button"
                      onClick={() => onRemove(i)}
                      aria-label={`Remove ${college.name}`}
                      className="grid h-10 w-10 place-items-center rounded-lg text-[#4b5563] hover:bg-[#f3f4f6]"
                    >
                      <X aria-hidden="true" className="h-[18px] w-[18px]" />
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {sections.map((section, s) => (
          <tbody key={section.head ?? s}>
            {section.head && (
              <tr>
                {/* One heading per layout: the phone table has no label column to span. */}
                {[
                  { span: colleges.length, show: "md:hidden" },
                  { span: colleges.length + 1, show: "hidden md:table-cell" },
                ].map(({ span, show }) => (
                  <th
                    key={show}
                    scope="colgroup"
                    colSpan={span}
                    className={`${show} ${PAD} border-b border-[#e2e5ea] bg-[#f3f4f6] py-[11px] text-left text-[15px] font-bold leading-[22px] text-[#111827]`}
                  >
                    {section.head}
                    {section.sub && <span className="ml-2 text-sm font-medium text-[#5b6472]">{section.sub}</span>}
                  </th>
                ))}
              </tr>
            )}
            {section.rows.map((row) => (
              <TableRow key={row.label} row={row} span={colleges.length}>
                {row.cells.map((cell, i) => (
                  <td key={colleges[i].id} className={cellClass}>
                    <CellView cell={cell} college={colleges[i]} onPhoto={onPhoto} />
                  </td>
                ))}
              </TableRow>
            ))}
          </tbody>
        ))}
        <tbody className="[&>tr:last-child>*]:border-b-0">
          <tr>
            {[
              { span: colleges.length, show: "md:hidden" },
              { span: colleges.length + 1, show: "hidden md:table-cell" },
            ].map(({ span, show }) => (
              <th key={show} scope="colgroup" colSpan={span} className={`${show} ${PAD} border-b border-[#e2e5ea] bg-[#f3f4f6] py-[11px] text-left text-[15px] font-bold leading-[22px] text-[#111827]`}>
                Next step
              </th>
            ))}
          </tr>
          <TableRow row={{ label: "Admission", cells: [], hideOnDiff: false }} span={colleges.length}>
            {colleges.map((college) => (
              <td key={college.id} className={cellClass}>
                {/* Messages go to the college's own account, so a college without one gets its page instead. */}
                {college.institutionId ? (
                  <button type="button" onClick={() => onAsk(college)} className="min-h-[46px] rounded-[10px] bg-brand-blue px-5 py-2 text-[15px] font-semibold text-white hover:bg-brand-hover">
                    Ask about admission
                  </button>
                ) : (
                  <Link href={collegePath(college)} className="inline-flex min-h-[46px] items-center rounded-[10px] border border-brand-blue px-5 py-2 text-[15px] font-semibold text-brand-blue hover:bg-[#f3f4ff]">
                    View college
                  </Link>
                )}
              </td>
            ))}
          </TableRow>
        </tbody>
      </table>
    </div>
  );
}
