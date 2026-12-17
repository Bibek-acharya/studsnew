"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { myPostsApi, POST_TYPES, type Community, type Draft, type MyPost, type PostInput, type PostType } from "@/services/myPostsApi";
import { btnOutline, btnPrimary, card, errorMessage, field, MAX_TITLE, mediaUrl, MIN_PUBLISH_TITLE, parseTags, tagError } from "./postHelpers";

export type ComposerTarget =
  | { kind: "new"; postType: PostType; communityId: number | null }
  | { kind: "draft"; draft: Draft }
  | { kind: "post"; post: MyPost };

interface Props {
  target: ComposerTarget;
  communities: Community[];
  onCancel: () => void;
  onPublished: (post: MyPost, communityName: string) => void;
  onDraftSaved: () => void;
  onUpdated: () => void;
}

function initial(target: ComposerTarget) {
  if (target.kind === "draft") {
    const d = target.draft;
    return { communityId: d.communityId, postType: d.postType, title: d.title, content: d.content, tags: d.tags.join(", "), imageUrl: d.imageUrl };
  }
  if (target.kind === "post") {
    const p = target.post;
    return { communityId: p.communityId, postType: p.postType, title: p.title, content: p.content, tags: p.tags.join(", "), imageUrl: p.imageUrl };
  }
  return { communityId: target.communityId ?? 0, postType: target.postType, title: "", content: "", tags: "", imageUrl: "" };
}

export default function Composer({ target, communities, onCancel, onPublished, onDraftSaved, onUpdated }: Props) {
  const [form, setForm] = useState(() => initial(target));
  const [file, setFile] = useState<File | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  // The URL of a file that already reached the server, so a retry reuses it.
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  // A new post saved as a draft mid-session keeps updating that draft.
  const draftId = useRef<number | null>(target.kind === "draft" ? target.draft.id : null);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const postable = communities.filter((c) => c.isGeneral || c.isMember);
  const community = postable.find((c) => c.id === form.communityId) ?? postable.find((c) => c.isGeneral) ?? postable[0];
  // A draft keeps its audience: if its community can't be posted to any more,
  // the student picks another one rather than it falling back to General.
  const needsCommunity = target.kind === "draft" && form.communityId !== 0 && !postable.some((c) => c.id === form.communityId);
  const tags = parseTags(form.tags);
  const title = form.title.trim();
  const titleLength = Array.from(title).length;
  const tagsProblem = tagError(tags);
  const editingPost = target.kind === "post";
  const cannotDraft = busy || needsCommunity || !title || titleLength > MAX_TITLE || Boolean(tagsProblem);
  const cannotPublish = cannotDraft || titleLength < MIN_PUBLISH_TITLE;

  const input = async (): Promise<PostInput> => {
    let imageUrl = form.imageUrl;
    if (file) {
      if (uploaded.current?.file !== file) uploaded.current = { file, url: await myPostsApi.upload(file) };
      imageUrl = uploaded.current.url;
    }
    return { communityId: community?.id ?? 0, postType: form.postType, title, content: form.content.trim(), tags, imageUrl };
  };

  const run = async (action: () => Promise<void>, fallback: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e, fallback));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const publish = () =>
    run(async () => {
      const data = await input();
      let post: MyPost;
      if (draftId.current !== null) {
        await myPostsApi.updateDraft(draftId.current, data);
        post = await myPostsApi.publishDraft(draftId.current);
      } else {
        post = await myPostsApi.createPost(data);
      }
      onPublished(post, community?.name ?? "General");
    }, "Your post could not be published. Please try again.");

  const saveDraft = () =>
    run(async () => {
      const data = await input();
      if (draftId.current !== null) await myPostsApi.updateDraft(draftId.current, data);
      else draftId.current = (await myPostsApi.createDraft(data)).id;
      onDraftSaved();
    }, "Your draft could not be saved. Please try again.");

  const saveChanges = () =>
    run(async () => {
      if (target.kind !== "post") return;
      await myPostsApi.updatePost(target.post.id, await input());
      onUpdated();
    }, "Your changes could not be saved. Please try again.");

  const image = preview || mediaUrl(form.imageUrl);

  return (
    <section aria-label={editingPost ? "Edit post" : "New post"} className={`${card} flex flex-col gap-4 p-5`}>
      {!editingPost && (
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-[#2E3450]">
          Posting in
          <select id="composer-community" value={needsCommunity ? "" : (community?.id ?? "")} onChange={(e) => setForm({ ...form, communityId: Number(e.target.value) })} disabled={busy} className={`${field} h-11`}>
            {needsCommunity && <option value="" disabled>Choose a community</option>}
            {postable.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {needsCommunity && (
            <span role="alert" className="text-xs font-normal text-[#B91C1C]">You’re no longer in this draft’s community. Choose where to post this.</span>
          )}
        </label>
      )}
      <div className="flex flex-col gap-1.5">
        <span id="composer-type" className="text-[13px] font-semibold text-[#2E3450]">Post type</span>
        <div role="radiogroup" aria-labelledby="composer-type" className="flex flex-wrap gap-2">
          {POST_TYPES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={form.postType === t} disabled={busy} onClick={() => setForm({ ...form, postType: t })}
              className={`h-9 rounded-full border px-3.5 text-[13px] font-semibold ${form.postType === t ? "border-[#0000F0] bg-[#EEF0FF] text-[#0000F0]" : "border-[#E4E7F2] bg-white text-[#5B6178]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="composer-title" className="text-[13px] font-semibold text-[#2E3450]">Title <span className="text-[#B91C1C]">*</span></label>
        <input id="composer-title" type="text" value={form.title} maxLength={MAX_TITLE} disabled={busy} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Best way to revise Organic Chemistry in a week?" className={`${field} h-[46px]`} />
        <span className="text-xs text-[#5B6178]">{Array.from(form.title).length}/{MAX_TITLE} · at least {MIN_PUBLISH_TITLE} characters to publish</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="composer-body" className="text-[13px] font-semibold text-[#2E3450]">Details <span className="font-normal text-[#5B6178]">(optional)</span></label>
        <textarea id="composer-body" rows={5} value={form.content} disabled={busy} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Add details, what you’ve tried, or your tip" className={`${field} resize-y py-2.5 leading-normal`} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="composer-tags" className="text-[13px] font-semibold text-[#2E3450]">Tags <span className="font-normal text-[#5B6178]">(optional)</span></label>
        <input id="composer-tags" type="text" value={form.tags} disabled={busy} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="e.g. chemistry, neb, grade12" className={`${field} h-[46px]`} />
        {tagsProblem
          ? <span role="alert" className="text-xs text-[#B91C1C]">{tagsProblem}</span>
          : <span className="text-xs text-[#5B6178]">Separate with commas. Up to 5.</span>}
      </div>
      {!editingPost && image && (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="Image you added" className="max-h-64 w-full rounded-xl bg-[#F6F7FB] object-contain" />
          <button type="button" aria-label="Remove image" disabled={busy} onClick={() => { setFile(null); setForm({ ...form, imageUrl: "" }); }} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0B1035] shadow">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!editingPost && (
          <label className={`${btnOutline} cursor-pointer`}>
            <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
            Add image
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = ""; }} />
          </label>
        )}
        <span className="flex-1" />
        <button type="button" onClick={onCancel} disabled={busy} className={btnOutline}>Cancel</button>
        {editingPost ? (
          <button type="button" onClick={saveChanges} disabled={cannotPublish} className={btnPrimary}>Save changes</button>
        ) : (
          <>
            <button type="button" onClick={saveDraft} disabled={cannotDraft} className={btnOutline}>Save draft</button>
            <button type="button" onClick={publish} disabled={cannotPublish} className={btnPrimary}>Publish</button>
          </>
        )}
      </div>
    </section>
  );
}
