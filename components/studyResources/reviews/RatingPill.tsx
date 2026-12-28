/** The rating on a card's cover; opens the ratings and reviews dialog. */
export default function RatingPill({
  rating = 0,
  reviews,
  onClick,
}: {
  rating?: number;
  reviews: number;
  onClick: () => void;
}) {
  const rated = reviews > 0 && rating > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Ratings and reviews"
      className="absolute left-2.5 top-2.5 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-white/[.94] px-[11px] text-[12px] font-semibold shadow-[0_2px_6px_rgba(11,16,53,0.12)] hover:bg-[#EEF0F8]"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill={rated ? "#16A34A" : "#B6BBCC"}
        aria-hidden="true"
      >
        <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
      </svg>
      <span className={rated ? "text-[#0B1035]" : "text-[#8A90A6]"}>
        {rated
          ? `${Math.round((rating / 5) * 100)}%`
          : "None"}
      </span>
      {rated && (
        <span className="font-medium text-[#8A90A6]">({reviews})</span>
      )}
    </button>
  );
}
