"use client";

import VerifiedBadge from "@/components/ui/VerifiedBadge";
import React, { useCallback, useEffect, useId, useState } from "react";
import { Star, X } from "lucide-react";
import Modal from "@/components/ui/Modal";
import {
  NEGATIVE_TAGS,
  POSITIVE_TAGS,
  REVIEW_MAX_CHARS,
  reviewsApi,
  type ReviewEntry,
  type ReviewList,
  type ReviewSort,
  type ReviewSummary,
  type ReviewTarget,
} from "@/services/reviewsApi";
import { StarRow } from "./Stars";

const STAR_WORDS = ["Tap a star to rate", "Poor", "Fair", "Good", "Very good", "Excellent"];
const STAR_COLOURS = ["#5B6178", "#B91C1C", "#B45309", "#92400E", "#15803D", "#15803D"];

interface ReviewDialogProps {
  open: boolean;
  onClose: () => void;
  target: ReviewTarget;
  id: number;
  title: string;
  /** "notes", "mock test" — reads in "How would you rate this ...?". */
  noun: string;
  signedIn: boolean;
  onSignIn: () => void;
  /** Called after a save or removal so the card can show the new score. */
  onChanged: (summary: ReviewSummary) => void;
}

type Mode = "reviews" | "rate";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Ratings and reviews for one item: the distribution and the written reviews,
 * and the form to leave or edit your own. One dialog, two modes, so the "Rate
 * this" button and the rating chip open the same place.
 */
export default function ReviewDialog(props: ReviewDialogProps) {
  const { open, onClose, target, id, title, noun, signedIn, onSignIn, onChanged } = props;
  const uid = useId();
  const [mode, setMode] = useState<Mode>("reviews");
  const [sort, setSort] = useState<ReviewSort>("recent");
  const [data, setData] = useState<ReviewList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useCallback(
    async (nextSort: ReviewSort, signal?: AbortSignal) => {
      try {
        const list = await reviewsApi.list(target, id, { sort: nextSort, signal });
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
      .list(target, id, { sort, signal: controller.signal })
      .then((list) => {
        setData(list);
        setLoadError(null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoadError(err instanceof Error ? err.message : "Could not load reviews");
      });
    return () => controller.abort();
  }, [open, sort, target, id]);

  const startRate = () => {
    if (!signedIn) {
      onSignIn();
      return;
    }
    const mine = data?.mine;
    setStars(mine?.stars ?? 0);
    setTags(mine?.tags ?? []);
    setBody(mine?.body ?? "");
    setFormError(null);
    setDone(false);
    setMode("rate");
  };

  const close = () => {
    setMode("reviews");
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
  };

  const submit = async () => {
    if (stars < 1) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await reviewsApi.submit(target, id, { stars, tags, body: body.trim() });
      onChanged(res.summary);
      await load(sort);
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
      await load(sort);
      setMode("reviews");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not remove your rating");
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary;
  const max = Math.max(1, ...(summary?.distribution ?? [0]));

  return (
    <Modal
      open={open}
      onClose={close}
      labelledBy={`${uid}-title`}
      describedBy={`${uid}-desc`}
      size="md"
      panelClassName="max-h-[88vh] overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="m-0 text-lg font-bold text-[#0B1035]">
            {mode === "rate" ? (data?.mine ? "Edit your rating" : `Rate this ${noun}`) : "Ratings and reviews"}
          </h2>
          <p id={`${uid}-desc`} className="m-0 mt-0.5 truncate text-[13px] text-[#5B6178]">
            {title}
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

      {mode === "rate" && done && (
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

      {mode === "rate" && !done && (
        <div className="mt-5 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[#0B1035]">How would you rate this {noun}?</span>
            <div role="radiogroup" aria-label="Your rating" className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={stars === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => pickStars(n)}
                  className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-[#EEF0F8] focus-visible:outline-2 focus-visible:outline-[#2433F5]"
                >
                  <Star
                    size={36}
                    strokeWidth={1.5}
                    className={n <= shown ? "text-[#F59E0B]" : "text-[#CDD2E4]"}
                    fill={n <= shown ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
            <span className="min-h-[21px] text-sm font-semibold" style={{ color: STAR_COLOURS[shown] }}>
              {STAR_WORDS[shown]}
            </span>
          </div>

          {stars > 0 && (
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

          {formError && (
            <p role="alert" className="m-0 text-sm font-medium text-red-600">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {data?.mine ? (
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                className="min-h-11 border-0 bg-transparent px-1 text-sm font-semibold text-red-600 disabled:opacity-50"
              >
                Remove my rating
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode("reviews")}
                className="min-h-11 border-0 bg-transparent px-1 text-sm font-semibold text-[#5B6178]"
              >
                See all ratings
              </button>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("reviews")}
                className="h-11 rounded-lg border border-[#CDD2E4] bg-white px-5 text-sm font-semibold text-[#0B1035]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={stars < 1 || saving}
                className="h-11 rounded-lg bg-[#2433F5] px-5 text-sm font-semibold text-white hover:bg-[#1726C4] disabled:cursor-not-allowed disabled:bg-[#CDD2E4]"
              >
                {saving ? "Saving…" : data?.mine ? "Update rating" : "Submit rating"}
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === "reviews" && (
        <div className="mt-5 flex flex-col gap-5">
          {loadError && (
            <p role="alert" className="m-0 text-sm font-medium text-red-600">
              {loadError}
            </p>
          )}
          {!data && !loadError && <p className="m-0 text-sm text-[#5B6178]">Loading…</p>}

          {summary && summary.count === 0 && (
            <p className="m-0 text-sm text-[#5B6178]">
              No ratings yet. Used this {noun}? Your rating helps other students pick the right material.
            </p>
          )}

          {summary && summary.count > 0 && (
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex flex-col items-center gap-1">
                <span className="text-4xl font-bold text-[#0B1035]">{summary.average.toFixed(1)}</span>
                <StarRow value={summary.average} size={16} />
                <span className="text-xs text-[#5B6178]">{summary.count} ratings</span>
              </div>
              <ul className="m-0 flex min-w-[180px] flex-1 list-none flex-col gap-1.5 p-0">
                {summary.distribution.map((n, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-[#5B6178]">
                    <span className="w-6">{5 - i}★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF0F8]">
                      <span
                        className="block h-full rounded-full bg-[#F59E0B]"
                        style={{ width: `${(n / max) * 100}%` }}
                      />
                    </span>
                    <span className="w-8 text-right">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={startRate}
              className="h-11 rounded-lg bg-[#2433F5] px-5 text-sm font-semibold text-white hover:bg-[#1726C4]"
            >
              {!signedIn ? `Sign in to rate` : data?.mine ? "Edit my rating" : `Rate this ${noun}`}
            </button>
            {summary && summary.count > 1 && (
              <label className="flex items-center gap-2 text-sm text-[#5B6178]">
                Sort by
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as ReviewSort)}
                  className="h-10 rounded-lg border border-[#CDD2E4] bg-white px-2 text-sm text-[#0B1035]"
                >
                  <option value="recent">Most recent</option>
                  <option value="highest">Highest rated</option>
                  <option value="lowest">Lowest rated</option>
                </select>
              </label>
            )}
          </div>

          {data && data.reviews.length > 0 && (
            <ul className="m-0 flex list-none flex-col divide-y divide-[#E4E7F2] p-0">
              {data.reviews.map((review) => (
                <ReviewItem key={review.id} review={review} />
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

function ReviewItem({ review }: { review: ReviewEntry }) {
  return (
    <li className="flex flex-col gap-1.5 py-3.5">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-[#0B1035]">{review.mine ? "You" : review.author}<VerifiedBadge userId={review.user_id} /></span>
        <StarRow value={review.stars} size={13} />
        <span className="sr-only">{review.stars} out of 5</span>
        <span className="ml-auto text-xs text-[#5B6178]">{formatDate(review.created_at)}</span>
      </div>
      {review.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {review.tags.map((t) => (
            <span key={t} className="rounded-full bg-[#EEF0F8] px-2.5 py-0.5 text-xs font-medium text-[#2E3450]">
              {t}
            </span>
          ))}
        </div>
      )}
      {review.body && <p className="m-0 whitespace-pre-wrap text-sm leading-relaxed text-[#2E3450]">{review.body}</p>}
    </li>
  );
}
