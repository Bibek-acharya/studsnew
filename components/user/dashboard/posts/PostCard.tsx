"use client";

import { ArrowUp, Bookmark, MessageSquare, Pencil, Share2, Trash2 } from "lucide-react";
import type { MyPost } from "@/services/myPostsApi";
import Avatar from "./Avatar";
import { card, iconButton, mediaUrl, TYPE_STYLES, when } from "./postHelpers";

interface Props {
  post: MyPost;
  name: string;
  image?: string;
  commentsOpen: boolean;
  onToggleComments: () => void;
  onUpvote: () => void;
  onSave: () => void;
  onShare: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTag: (tag: string) => void;
  onVote: (optionIndex: number) => void;
  children?: React.ReactNode;
}

const action = "inline-flex h-[38px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-[#F1F2F8]";

export default function PostCard({ post, name, image, commentsOpen, onToggleComments, onUpvote, onSave, onShare, onEdit, onDelete, onTag, onVote, children }: Props) {
  return (
    <article className={`${card} flex flex-col gap-3.5 px-5 pb-3.5 pt-[22px] sm:px-6`}>
      <div className="flex items-center gap-3">
        <Avatar name={name} image={image} className="h-11 w-11" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] text-[#5B6178]">
            <strong className="text-[#0B1035]">{name}</strong>
            {post.communityName && <> in <span className="font-semibold text-[#2563EB]">{post.communityName}</span></>}
          </span>
          <span className="text-[13px] text-[#8A90A8]">{when(post.createdAt)}</span>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TYPE_STYLES[post.postType]}`}>{post.postType}</span>
        <button type="button" onClick={onEdit} aria-label="Edit post" title="Edit" className={iconButton}>
          <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <button type="button" onClick={onDelete} aria-label="Delete post" title="Delete" className={iconButton}>
          <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="break-words text-[19px] font-bold leading-snug text-[#0B1035]">{post.title}</h3>
        {post.content && <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-[#2E3450]">{post.content}</p>}
      </div>
      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <button key={t} type="button" onClick={() => onTag(t)} className="h-7 rounded-full bg-[#F1F2F8] px-2.5 text-xs font-semibold text-[#2E3450]">#{t}</button>
          ))}
        </div>
      )}
      {post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(post.imageUrl)} alt="" className="max-h-[420px] w-full rounded-xl bg-[#F6F7FB] object-contain" />
      )}
      {post.isPoll && post.pollOptions.length > 0 && (
        <div role="group" aria-label="Poll" className="flex flex-col gap-2">
          {post.pollOptions.map((option, i) => {
            const voted = post.votedOption !== null;
            const pct = post.totalVotes > 0 ? Math.round(((post.pollResults[i] ?? 0) / post.totalVotes) * 100) : 0;
            const mine = post.votedOption === i;
            return (
              <button
                key={i}
                type="button"
                disabled={voted}
                aria-label={voted ? undefined : `Vote for ${option}`}
                onClick={() => onVote(i)}
                className={`relative overflow-hidden rounded-[10px] border px-3.5 py-2.5 text-left text-sm font-semibold ${mine ? "border-[#0000F0] bg-[#F3F4FF] text-[#0000F0]" : "border-[#E4E7F2] bg-white text-[#0B1035]"} ${voted ? "cursor-default" : "hover:bg-[#F6F7FB]"}`}
              >
                {voted && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#E3E6FF]" style={{ width: `${pct}%` }} />}
                <span className="relative flex items-center justify-between gap-3">
                  <span className="break-words">{option}</span>
                  {voted && <span>{pct}%</span>}
                </span>
              </button>
            );
          })}
          <span className="text-xs font-medium text-[#5B6178]">{post.totalVotes} {post.totalVotes === 1 ? "vote" : "votes"}</span>
        </div>
      )}
      {post.videoUrl && <video src={mediaUrl(post.videoUrl)} controls preload="metadata" className="max-h-[420px] w-full rounded-xl bg-black" />}
      <div className="flex flex-wrap items-center gap-1 border-t border-[#EEF0F6] pt-2.5">
        <button type="button" onClick={onUpvote} aria-label="Upvote" aria-pressed={post.upvoted} className={`${action} ${post.upvoted ? "bg-[#EEF0FF] text-[#0000F0]" : "text-[#5B6178]"}`}>
          <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
          {post.upvotes}
        </button>
        <button type="button" onClick={onToggleComments} aria-label="Comments" aria-expanded={commentsOpen} className={`${action} text-[#5B6178]`}>
          <MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
          {post.comments}
        </button>
        <button type="button" onClick={onShare} aria-label="Share post" className={`${action} text-[#5B6178]`}>
          <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />
          Share
        </button>
        <span className="flex-1" />
        <button type="button" onClick={onSave} aria-label="Save post" aria-pressed={post.saved} className={`${action} ${post.saved ? "text-[#0000F0]" : "text-[#5B6178]"}`}>
          <Bookmark className="h-[18px] w-[18px]" fill={post.saved ? "currentColor" : "none"} aria-hidden="true" />
          {post.saved ? "Saved" : "Save"}
        </button>
      </div>
      {children}
    </article>
  );
}
