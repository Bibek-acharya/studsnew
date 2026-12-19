"use client";

import { POST_TYPES, type PostType } from "@/services/myPostsApi";
import { TYPE_STYLES, parseTags, tagError } from "@/components/user/dashboard/posts/postHelpers";

/** The post-type pill. Renders nothing for posts that predate types. */
export function PostTypeBadge({ type }: { type: string | undefined }) {
  if (!type || !POST_TYPES.includes(type as PostType)) return null;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TYPE_STYLES[type as PostType]}`}>
      {type}
    </span>
  );
}

/** A post's tags as chips; clicking one narrows the feed to that tag. */
export function PostTagChips({ tags, onTag }: { tags: string[] | undefined; onTag: (tag: string) => void }) {
  if (!tags || tags.length === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onTag(t)}
          className="h-6 rounded-full bg-slate-100 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
        >
          #{t}
        </button>
      ))}
    </div>
  );
}

/** The composer's post-type picker and tags field. Tags stay a string so typing is smooth. */
export function ComposerTypeAndTags({
  type,
  onType,
  tags,
  onTags,
}: {
  type: string;
  onType: (type: PostType) => void;
  tags: string;
  onTags: (tags: string) => void;
}) {
  const problem = tagError(parseTags(tags));
  return (
    <div className="mb-3 space-y-3 sm:mb-4">
      <div>
        <span id="forum-post-type" className="mb-1.5 block text-xs font-semibold text-slate-500">Post type</span>
        <div role="radiogroup" aria-labelledby="forum-post-type" className="flex flex-wrap gap-2">
          {POST_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => onType(t)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${type === t ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-500"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div>
        <input
          type="text"
          aria-label="Tags"
          value={tags}
          onChange={(e) => onTags(e.target.value)}
          placeholder="Tags (optional), e.g. chemistry, neb"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
        {problem && <p role="alert" className="mt-1 text-xs text-red-600">{problem}</p>}
      </div>
    </div>
  );
}
