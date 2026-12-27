"use client";

import Link from "next/link";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React, { useCallback, useEffect, useId, useState } from "react";
import {
  BarChart2,
  FileText,
  Lock,
  LogIn,
  MessageSquare,
  Star,
  User,
  UserPlus,
  X,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import {
  NEGATIVE_TAGS,
  POSITIVE_TAGS,
  REVIEW_MAX_CHARS,
  reviewsApi,
  type ReviewEntry,
  type ReviewList,
  type ReviewSummary,
  type ReviewTarget,
} from "@/services/reviewsApi";
import { StarRow } from "./Stars";

const STAR_WORDS = ["Tap a star to rate", "Poor", "Fair", "Good", "Very good", "Excellent"];

interface ReviewDialogProps {
  open: boolean;
  onClose: () => void;
  target: ReviewTarget;
  id: number;
  title: string;
  /** "notes", "mock test" — reads in "How would you rate this ...?". */
  noun: string;
  signedIn: boolean;
  /** Called after a save or removal so the card can show the new score. */
  onChanged: (summary: ReviewSummary) => void;
}

type Mode = "reviews" | "rate";

/**
 * Ratings and reviews for one item: the distribution and the written reviews,
 * and the form to leave or edit your own. An item nobody has rated opens straight
 * on the form.
 */
export default function ReviewDialog(props: ReviewDialogProps) {
  const { open, onClose, target, id, title, noun, signedIn, onChanged } = props;
  const uid = useId();
  // null = not chosen yet, so it follows whether anyone has rated this.
  const [mode, setMode] = useState<Mode | null>(null);
  // Stars picked while signed out survive the trip through sign-in.
  const draftKey = `rating:${target}:${id}`;
  const [data, setData] = useState<ReviewList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stars, setStars] = useState(() =>
    typeof window === "undefined" ? 0 : Number(window.sessionStorage.getItem(draftKey)) || 0,
  );
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const list = await reviewsApi.list(target, id, { sort: "recent", signal });
        setData(list);
        setLoadError(null);
      } catch (err) {
        if (signal?.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Could not load reviews");
      }
    },
    [target, id],
  );

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    reviewsApi
      .list(target, id, { sort: "recent", signal: controller.signal })
      .then((list) => {
        setData(list);
        setLoadError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Could not load reviews");
      });
    return () => controller.abort();
  }, [open, target, id]);

  // A tap on a star in the summary view carries that star into the form.
  const startRate = (n: number) => {
    const mine = data?.mine;
    setStars(n);
    setTags(mine?.tags ?? []);
    setBody(mine?.body ?? "");
    setFormError(null);
    setDone(false);
    setMode("rate");
    if (!signedIn) window.sessionStorage.setItem(draftKey, String(n));
  };

  const close = () => {
    setMode(null);
    setDone(false);
    onClose();
  };

  const shown = hover || stars;
  const tagList = stars >= 4 ? data?.tags.positive ?? POSITIVE_TAGS : data?.tags.negative ?? NEGATIVE_TAGS;

  const pickStars = (n: number) => {
    // Tags are specific to the sentiment, so changing across the 3/4 boundary
    // clears them rather than leaving a "Has errors" on a 5-star review.
    if ((n >= 4) !== (stars >= 4)) setTags([]);
    setStars(n);
    if (!signedIn) window.sessionStorage.setItem(draftKey, String(n));
  };

  const submit = async () => {
    if (stars < 1) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await reviewsApi.submit(target, id, { stars, tags, body: body.trim() });
      window.sessionStorage.removeItem(draftKey);
      // Pinned first, so the first rating does not flip the view before the thanks.
      setMode("rate");
      onChanged(res.summary);
      await load();
      setDone(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save your rating");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      const summary = await reviewsApi.remove(target, id);
      onChanged(summary);
      await load();
      setStars(0);
      setMode("reviews");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not remove your rating");
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary;
  const total = Math.max(1, summary?.count ?? 0);
  const view: Mode = mode ?? (summary?.count === 0 ? "rate" : "reviews");
  const back = encodeURIComponent(typeof window === "undefined" ? "/" : window.location.pathname);

  const starPicker = (value: number, onPick: (n: number) => void) => (
    <div role="radiogroup" aria-label="Your rating" className="flex gap-2" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= (hover || value);
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onPick(n)}
            className={`flex h-[50px] w-[50px] cursor-pointer items-center justify-center rounded-[10px] border-2 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#2433F5] ${
              value === n ? "border-[#E59A06]" : "border-transparent"
            }`}
          >
            <Star
              size={38}
              strokeWidth={1.75}
              className={on ? "text-[#D98206]" : "text-[#7C83A3]"}
              fill={on ? "#FDB11C" : "#F1F2F9"}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
  const starLabel = (
    <span className={`text-base ${shown ? "font-bold text-[#0B1035]" : "font-semibold text-[#5B6178]"}`}>
      {shown ? `${shown} of 5: ${STAR_WORDS[shown]}` : STAR_WORDS[0]}
    </span>
  );

  return (
    <Modal
      open={open}
      onClose={close}
      labelledBy={`${uid}-title`}
      describedBy={`${uid}-desc`}
      size="md"
      panelClassName="max-h-[88vh] overflow-y-auto rounded-2xl sm:p-8"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="m-0 text-[22px] font-bold text-[#0B1035]">
            {view === "rate" ? (data?.mine ? "Edit your rating" : `Rate this ${noun}`) : "Ratings and reviews"}
          </h2>
          <p id={`${uid}-desc`} className="m-0 mt-1 flex items-center gap-2 text-sm text-[#5B6178]">
            <FileText size={16} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{title}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#5B6178] hover:bg-[#EEF0F8]"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {view === "rate" && done && (
        <div className="mt-6 flex flex-col items-center gap-3 text-center" role="status">
          <h3 className="m-0 text-lg font-bold text-[#0B1035]">Thanks for rating!</h3>
          <p className="m-0 text-sm text-[#5B6178]">
            Your {stars}-star rating now counts towards this {noun}&apos;s score.
          </p>
          {summary && (
            <p className="m-0 text-sm text-[#0B1035]">
              New average <strong>{summary.average.toFixed(1)}</strong> · {summary.count} ratings
            </p>
          )}
          <button
            type="button"
            onClick={() => setMode("reviews")}
            className="h-11 rounded-lg bg-[#2433F5] px-6 text-sm font-semibold text-white hover:bg-[#1726C4]"
          >
            See all ratings
          </button>
        </div>
      )}

      {view === "rate" && !done && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <span className="text-base font-bold text-[#0B1035]">How would you rate this {noun}?</span>
            {starPicker(stars, pickStars)}
            {starLabel}
          </div>

          {!signedIn && (
            <div className="flex flex-col gap-2 border-t border-[#D5D9E8] pt-6">
              <h3 className="m-0 flex items-center gap-2.5 text-base font-bold text-[#0B1035]">
                <Lock size={18} className="text-[#2433F5]" aria-hidden="true" />
                Sign in to submit your rating
              </h3>
              <p className="m-0 text-[15px] text-[#5B6178]">We&rsquo;ll keep your stars. You can add a review after.</p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Link
                  href="/register"
                  className="flex h-12 items-center justify-center gap-2 rounded-[10px] border border-[#7C83A3] bg-white text-[15px] font-bold text-[#0B1035] no-underline hover:bg-[#EEF0F8]"
                >
                  <UserPlus size={18} aria-hidden="true" />
                  Create account
                </Link>
                <Link
                  href={`/login?redirect=${back}`}
                  className="flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#2433F5] text-[15px] font-bold text-white no-underline hover:bg-[#1726C4]"
                >
                  <LogIn size={18} aria-hidden="true" />
                  Sign in
                </Link>
              </div>
            </div>
          )}

          {signedIn && stars > 0 && (
            <div className="flex flex-col gap-2.5">
              <span className="text-sm font-semibold text-[#0B1035]">
                {stars >= 4 ? "What did you like?" : "What could be better?"}{" "}
                <span className="font-normal text-[#5B6178]">(optional)</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {tagList.map((tag) => {
                  const on = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTags(on ? tags.filter((t) => t !== tag) : [...tags, tag])}
                      className={`min-h-10 rounded-full border px-3.5 text-[13px] font-semibold ${
                        on
                          ? "border-[#2433F5] bg-[#ECEEFF] text-[#2433F5]"
                          : "border-[#E4E7F2] bg-white text-[#2E3450]"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {signedIn && stars > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-body`} className="text-sm font-semibold text-[#0B1035]">
              Write a review <span className="font-normal text-[#5B6178]">(optional)</span>
            </label>
            <textarea
              id={`${uid}-body`}
              value={body}
              maxLength={REVIEW_MAX_CHARS}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="What helped you, or what could be better?"
              className="w-full resize-y rounded-lg border border-[#CDD2E4] p-3 text-sm text-[#0B1035] outline-none focus:border-[#2433F5]"
            />
            <span className="self-end text-xs text-[#5B6178]">
              {body.length}/{REVIEW_MAX_CHARS}
            </span>
          </div>
          )}

          {formError && (
            <p role="alert" className="m-0 text-sm font-medium text-red-600">
              {formError}
            </p>
          )}

          {signedIn && (
            <button
              type="button"
              onClick={submit}
              disabled={stars < 1 || saving}
              className="h-12 rounded-[10px] bg-[#2433F5] text-[15px] font-bold text-white hover:bg-[#1726C4] disabled:cursor-not-allowed disabled:bg-[#CDD2E4]"
            >
              {saving ? "Saving…" : data?.mine ? "Update rating" : "Submit rating"}
            </button>
          )}
          {data?.mine && (
            <button
              type="button"
              onClick={remove}
              disabled={saving}
              className="min-h-11 border-0 bg-transparent text-sm font-semibold text-red-600 disabled:opacity-50"
            >
              Remove my rating
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("reviews")}
            className="inline-flex min-h-11 items-center justify-center gap-2 border-0 bg-transparent text-[15px] font-bold text-[#5B6178] hover:text-[#2433F5]"
          >
            <BarChart2 size={18} aria-hidden="true" />
            See all ratings
          </button>
        </div>
      )}

      {view === "reviews" && (
        <div className="mt-6 flex flex-col gap-5">
          {loadError && (
            <p role="alert" className="m-0 text-sm font-medium text-red-600">
              {loadError}
            </p>
          )}
          {!data && !loadError && <p className="m-0 text-sm text-[#5B6178]">Loading…</p>}

          {summary && summary.count === 0 && (
            <p className="m-0 text-sm text-[#5B6178]">No ratings yet.</p>
          )}

          {summary && summary.count > 0 && (
            <div className="flex flex-wrap items-center gap-8">
              <div className="flex flex-col items-start gap-1">
                <span className="text-5xl font-bold leading-none text-[#0B1035]">{summary.average.toFixed(1)}</span>
                <StarRow value={summary.average} size={20} />
                <span className="text-sm text-[#5B6178]">
                  {summary.count} rating{summary.count === 1 ? "" : "s"}
                </span>
              </div>
              <ul className="m-0 flex min-w-[180px] flex-1 list-none flex-col gap-2 p-0">
                {summary.distribution.map((n, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-[#2E3450]">
                    <span className="w-3 text-right">{5 - i}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E4E7F2]">
                      <span
                        className="block h-full rounded-full bg-[#F0A006]"
                        style={{ width: `${(n / total) * 100}%` }}
                      />
                    </span>
                    <span className="w-6 text-right">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data && (
            <div className="flex flex-col gap-3 border-t border-[#D5D9E8] pt-5">
              <span className="text-base font-bold text-[#0B1035]">
                {data.mine ? "Your rating" : "Used this too? Add your rating"}
              </span>
              {starPicker(data.mine?.stars ?? 0, startRate)}
              {starLabel}
            </div>
          )}

          {data && data.reviews.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-[#D5D9E8] pt-5">
              <h3 className="m-0 flex items-center gap-2.5 text-base font-bold text-[#0B1035]">
                <MessageSquare size={20} className="text-[#2433F5]" aria-hidden="true" />
                What students say
              </h3>
              <ul className="m-0 flex list-none flex-col gap-4 p-0">
                {data.reviews.map((review) => (
                  <ReviewItem key={review.id} review={review} />
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={close}
            className="h-12 self-end rounded-[10px] border border-[#CDD2E4] bg-white px-7 text-[15px] font-bold text-[#0B1035] hover:bg-[#EEF0F8]"
          >
            Close
          </button>
        </div>
      )}
    </Modal>
  );
}

function ReviewItem({ review }: { review: ReviewEntry }) {
  return (
    <li className="flex gap-3.5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECEEFF] text-[#2433F5]">
        <User size={22} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[15px] font-bold text-[#0B1035]">{review.mine ? "You" : review.author}<VerifiedBadge userId={review.user_id} /></span>
          <StarRow value={review.stars} size={17} />
          <span className="sr-only">{review.stars} out of 5</span>
        </div>
        {review.body && <p className="m-0 whitespace-pre-wrap text-[15px] leading-relaxed text-[#2E3450]">{review.body}</p>}
      </div>
    </li>
  );
}
