"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HelpCircle, ImagePlus, Lightbulb, Pencil, PenSquare, Search, Trash2 } from "lucide-react";
import { useAuth } from "@/services/AuthContext";
import { myPostsApi, type Community, type Draft, type MyPost, type PostComment, type PostSort, type PostTotals, type PostType } from "@/services/myPostsApi";
import { Toast } from "@/components/ui/Toast";
import DialogShell from "@/components/user/dashboard/help/DialogShell";
import RetryError from "@/components/user/dashboard/help/RetryError";
import Avatar from "./Avatar";
import Comments from "./Comments";
import Composer, { type ComposerTarget } from "./Composer";
import PostCard from "./PostCard";
import SidePanel from "./SidePanel";
import { btnOutline, btnPrimary, card, errorMessage, field, iconButton, when } from "./postHelpers";

type Tab = "published" | "drafts";
type Confirm =
  | { kind: "post"; post: MyPost }
  | { kind: "draft"; draft: Draft }
  | { kind: "comment"; comment: PostComment; postId: number };

const CONFIRM_COPY = {
  post: { title: "Delete this post?", body: "Its comments and upvotes go with it. This can’t be undone." },
  draft: { title: "Delete this draft?", body: "This can’t be undone." },
  comment: { title: "Delete this comment?", body: "Any replies to it are deleted too. This can’t be undone." },
};

function Empty({ title, text, onCompose }: { title: string; text: string; onCompose?: () => void }) {
  return (
    <section className={`${card} flex flex-col items-center gap-3.5 px-6 pb-16 pt-14 text-center`}>
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
        <PenSquare className="h-10 w-10" aria-hidden="true" />
      </span>
      <h3 className="mt-2 text-[21px] font-bold text-[#0B1035]">{title}</h3>
      <p className="max-w-[440px] text-[15px] leading-relaxed text-[#5B6178]">{text}</p>
      {onCompose && <button type="button" onClick={onCompose} className={`${btnPrimary} mt-2`}>Create a post</button>}
    </section>
  );
}

export default function MyPostsPage() {
  const { user } = useAuth();
  const me = user as { id?: number; first_name?: string; last_name?: string; image_url?: string } | null;
  const name = [me?.first_name, me?.last_name].filter(Boolean).join(" ") || "Student";

  const [tab, setTab] = useState<Tab>("published");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<PostSort>("newest");
  const [communityId, setCommunityId] = useState<number | null>(null);

  const [posts, setPosts] = useState<MyPost[] | null>(null);
  const [totals, setTotals] = useState<PostTotals | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [postsFailed, setPostsFailed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [draftsFailed, setDraftsFailed] = useState(false);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [busyCommunity, setBusyCommunity] = useState<number | null>(null);

  const [composer, setComposer] = useState<{ key: number; target: ComposerTarget } | null>(null);
  const [openComments, setOpenComments] = useState<number | null>(null);
  const [commentsVersion, setCommentsVersion] = useState(0);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" }>({ message: "", type: "success" });

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const busyPosts = useRef(new Set<string>());
  const composerKey = useRef(0);

  const notify = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    if (query.trim() === q) return;
    const t = setTimeout(() => setQ(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query, q]);

  const loadPosts = useCallback(() => {
    const id = ++request.current;
    return myPostsApi.listPosts({ q, sort, communityId, page: 1 }).then(
      (res) => {
        if (id !== request.current) return;
        setPostsFailed(false);
        setPosts(res.posts);
        setTotals(res.totals);
        setHasMore(res.hasMore);
        setPage(1);
      },
      () => {
        if (id === request.current) setPostsFailed(true);
      },
    );
  }, [q, sort, communityId]);

  const loadDrafts = useCallback(
    () =>
      myPostsApi.listDrafts().then(
        (list) => {
          setDraftsFailed(false);
          setDrafts(list);
        },
        () => setDraftsFailed(true),
      ),
    [],
  );

  const loadCommunities = useCallback(
    () => myPostsApi.communities().then(setCommunities, () => notify("We couldn’t load the communities.", "error")),
    [notify],
  );

  useEffect(() => { void loadPosts(); }, [loadPosts]);
  useEffect(() => { void loadDrafts(); void loadCommunities(); }, [loadDrafts, loadCommunities]);

  const loadMore = async () => {
    if (loadingMore) return;
    const id = request.current;
    setLoadingMore(true);
    try {
      const res = await myPostsApi.listPosts({ q, sort, communityId, page: page + 1 });
      if (id !== request.current) return;
      setPosts((prev) => {
        const seen = new Set((prev ?? []).map((p) => p.id));
        return [...(prev ?? []), ...res.posts.filter((p) => !seen.has(p.id))];
      });
      setHasMore(res.hasMore);
      setPage(page + 1);
    } catch {
      notify("We couldn’t load more posts. Please try again.", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const compose = (target: ComposerTarget) => {
    composerKey.current += 1;
    setComposer({ key: composerKey.current, target });
  };
  const composeNew = (postType: PostType = "Discussion") => compose({ kind: "new", postType, communityId });

  const patchPost = (id: number, patch: Partial<MyPost>) =>
    setPosts((prev) => prev?.map((p) => (p.id === id ? { ...p, ...patch } : p)) ?? prev);

  const toggle = async (kind: "upvote" | "save", post: MyPost) => {
    const key = `${kind}:${post.id}`;
    if (busyPosts.current.has(key)) return;
    busyPosts.current.add(key);
    try {
      if (kind === "upvote") {
        const res = await myPostsApi.toggleUpvote(post.id);
        patchPost(post.id, { upvotes: res.upvotes, upvoted: res.upvoted });
        setTotals((t) => t && { ...t, upvotes: t.upvotes + res.upvotes - post.upvotes });
      } else {
        const res = await myPostsApi.toggleSave(post.id);
        patchPost(post.id, { saved: res.saved });
      }
    } catch {
      notify("That didn’t work. Please try again.", "error");
    } finally {
      busyPosts.current.delete(key);
    }
  };

  const vote = async (post: MyPost, optionIndex: number) => {
    const key = `vote:${post.id}`;
    if (busyPosts.current.has(key)) return;
    busyPosts.current.add(key);
    try {
      const res = await myPostsApi.votePoll(post.id, optionIndex);
      patchPost(post.id, { pollResults: res.pollResults, totalVotes: res.totalVotes, votedOption: res.votedOption });
    } catch {
      notify("Your vote didn’t go through. Please try again.", "error");
    } finally {
      busyPosts.current.delete(key);
    }
  };

  const share = async (post: MyPost) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/campus-forum/${post.id}`);
      notify("Link copied");
    } catch {
      notify("We couldn’t copy the link.", "error");
    }
  };

  const toggleJoin = async (community: Community) => {
    if (busyCommunity !== null) return;
    setBusyCommunity(community.id);
    try {
      await myPostsApi.toggleJoin(community.id);
      await loadCommunities();
      notify(community.isMember ? `You left ${community.name}` : `You joined ${community.name}`);
    } catch (e) {
      notify(errorMessage(e, "That didn’t work. Please try again."), "error");
    } finally {
      setBusyCommunity(null);
    }
  };

  const confirmDelete = async () => {
    if (!confirm || deleting) return;
    setDeleting(true);
    try {
      if (confirm.kind === "post") {
        await myPostsApi.deletePost(confirm.post.id);
        notify("Post deleted");
        void loadPosts();
      } else if (confirm.kind === "draft") {
        await myPostsApi.deleteDraft(confirm.draft.id);
        if (composer?.target.kind === "draft" && composer.target.draft.id === confirm.draft.id) setComposer(null);
        notify("Draft deleted");
        void loadDrafts();
      } else {
        await myPostsApi.deleteComment(confirm.comment.id);
        notify("Comment deleted");
        setCommentsVersion((v) => v + 1);
        void loadPosts();
      }
      setConfirm(null);
    } catch (e) {
      notify(errorMessage(e, "That couldn’t be deleted. Please try again."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const tabs: Array<[Tab, string]> = [
    ["published", totals ? `Published (${totals.posts})` : "Published"],
    ["drafts", drafts ? `Drafts (${drafts.length})` : "Drafts"],
  ];
  const activeName = communities.find((c) => c.id === communityId)?.name;
  const filtered = Boolean(q || communityId);

  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <SidePanel
        name={name}
        image={me?.image_url}
        totals={totals}
        communities={communities}
        activeCommunity={communityId}
        busyCommunity={busyCommunity}
        onCompose={() => composeNew()}
        onPick={(id) => { setTab("published"); setCommunityId((c) => (c === id ? null : id)); }}
        onToggleJoin={toggleJoin}
      />
      <div className="flex w-full min-w-0 flex-1 flex-col gap-[18px]">
        {composer ? (
          <Composer
            key={composer.key}
            target={composer.target}
            communities={communities}
            onCancel={() => setComposer(null)}
            onPublished={(post, communityName) => {
              setComposer(null);
              setTab("published");
              notify(post.coinsAwarded > 0 ? `Posted to ${communityName} · +${post.coinsAwarded} coins` : `Posted to ${communityName}`);
              void loadPosts();
              void loadDrafts();
            }}
            onDraftSaved={() => {
              setComposer(null);
              setTab("drafts");
              notify("Saved as a draft");
              void loadDrafts();
            }}
            onUpdated={() => {
              setComposer(null);
              notify("Changes saved");
              void loadPosts();
            }}
          />
        ) : (
          <section className={`${card} flex flex-col gap-3 p-4`}>
            <div className="flex items-center gap-3">
              <Avatar name={name} image={me?.image_url} className="h-11 w-11" />
              <button type="button" onClick={() => composeNew()} className="h-11 min-w-0 flex-1 truncate rounded-full border border-[#E4E7F2] bg-[#F6F7FB] px-4 text-left text-sm text-[#5B6178]">
                Start a post, ask a question or share a tip…
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {([["Photo", ImagePlus, "Discussion"], ["Question", HelpCircle, "Question"], ["Study tip", Lightbulb, "Tip"]] as const).map(([label, Icon, type]) => (
                <button key={label} type="button" onClick={() => composeNew(type)} className="inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#5B6178] hover:bg-[#F1F2F8]">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EEF0F6] p-[5px]">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`h-10 rounded-[9px] px-[18px] text-[15px] font-semibold ${tab === id ? "bg-white text-[#0B1035] shadow-sm" : "text-[#5B6178]"}`}>
                {label}
              </button>
            ))}
          </div>
          {tab === "published" && (
            <>
              <span className="hidden flex-1 sm:block" />
              <div className="flex h-[42px] w-full items-center gap-2 rounded-[10px] border border-[#E4E7F2] bg-white px-3 text-[#8A90A8] sm:w-[220px]">
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
                <input type="search" aria-label="Search my posts" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search my posts" className="min-w-0 flex-1 bg-transparent text-sm text-[#0B1035] outline-none" />
              </div>
              <select aria-label="Sort posts" value={sort} onChange={(e) => setSort(e.target.value as PostSort)} className={`${field} h-[42px] !w-auto !text-sm`}>
                <option value="newest">Newest</option>
                <option value="upvoted">Most upvoted</option>
                <option value="discussed">Most discussed</option>
              </select>
            </>
          )}
        </div>

        {tab === "published" ? (
          <>
            {communityId !== null && (
              <div className="flex items-center gap-2 text-sm text-[#2E3450]">
                Showing posts in <strong>{activeName}</strong>
                <button type="button" aria-label="Clear filter" onClick={() => setCommunityId(null)} className="h-[30px] rounded-full border border-[#E4E7F2] bg-white px-2.5 text-xs font-semibold text-[#5B6178]">Clear ✕</button>
              </div>
            )}
            {postsFailed ? (
              <section className={card}><RetryError message="We couldn’t load your posts." onRetry={loadPosts} /></section>
            ) : posts === null ? (
              <div aria-busy="true" className="flex flex-col gap-[18px]">
                {[0, 1].map((i) => <div key={i} className={`${card} h-40 animate-pulse`} />)}
              </div>
            ) : posts.length === 0 ? (
              filtered
                ? <Empty title="No posts match your filters" text="Try another word or clear the community filter." />
                : <Empty title="You haven’t posted anything yet" text="Ask a question, share a tip or start a discussion with other students." onCompose={() => composeNew()} />
            ) : (
              <>
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    name={name}
                    image={me?.image_url}
                    commentsOpen={openComments === post.id}
                    onToggleComments={() => setOpenComments((c) => (c === post.id ? null : post.id))}
                    onUpvote={() => void toggle("upvote", post)}
                    onSave={() => void toggle("save", post)}
                    onShare={() => void share(post)}
                    onEdit={() => compose({ kind: "post", post })}
                    onDelete={() => setConfirm({ kind: "post", post })}
                    onTag={(t) => setQuery(t)}
                    onVote={(i) => void vote(post, i)}
                  >
                    {openComments === post.id && (
                      <Comments
                        postId={post.id}
                        userId={me?.id}
                        version={commentsVersion}
                        onAdded={() => {
                          patchPost(post.id, { comments: post.comments + 1 });
                          setTotals((t) => t && { ...t, comments: t.comments + 1 });
                        }}
                        onDelete={(comment) => setConfirm({ kind: "comment", comment, postId: post.id })}
                        onError={(m) => notify(m, "error")}
                      />
                    )}
                  </PostCard>
                ))}
                {hasMore && (
                  <button type="button" onClick={loadMore} disabled={loadingMore} className={`${btnOutline} self-center`}>Load more</button>
                )}
              </>
            )}
          </>
        ) : draftsFailed ? (
          <section className={card}><RetryError message="We couldn’t load your drafts." onRetry={loadDrafts} /></section>
        ) : drafts === null ? (
          <div aria-busy="true" className={`${card} h-28 animate-pulse`} />
        ) : drafts.length === 0 ? (
          <Empty title="No drafts" text="Posts you save for later show up here. Only you can see them." onCompose={() => composeNew()} />
        ) : (
          drafts.map((draft) => (
            <article key={draft.id} className={`${card} flex items-center gap-3 px-5 py-4`}>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-bold text-[#0B1035]">{draft.title}</h3>
                <span className="text-[13px] text-[#8A90A8]">Draft · {draft.postType} · saved {when(draft.updatedAt)}</span>
              </div>
              <button type="button" aria-label="Edit draft" title="Edit" onClick={() => compose({ kind: "draft", draft })} className={iconButton}>
                <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <button type="button" aria-label="Delete draft" title="Delete" onClick={() => setConfirm({ kind: "draft", draft })} className={iconButton}>
                <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </article>
          ))
        )}
      </div>

      {confirm && (
        <DialogShell
          titleId="my-posts-confirm"
          title={CONFIRM_COPY[confirm.kind].title}
          onClose={() => setConfirm(null)}
          locked={deleting}
          footer={
            <>
              <button type="button" onClick={() => setConfirm(null)} disabled={deleting} className={btnOutline}>Cancel</button>
              <button type="button" onClick={confirmDelete} disabled={deleting} className={`${btnPrimary} !bg-[#B91C1C] hover:!bg-[#991B1B]`}>Delete</button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-[#2E3450]">{CONFIRM_COPY[confirm.kind].body}</p>
        </DialogShell>
      )}
      <Toast message={toast.message} type={toast.type} />
    </div>
  );
}
