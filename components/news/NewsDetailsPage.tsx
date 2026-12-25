"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/services/AuthContext";
import ShareCollegeModal from "@/app/find-college/[id]/ShareCollegeModal";
import {
  fetchNewsComments,
  postNewsComment,
  NewsComment,
  fetchPublicNewsBySlug,
  incrementNewsShare,
} from "@/services/newsApi";
import { fetchInstitutionNewsBySlug } from "@/services/institutionNewsApi";
import { getPublicNewsBySlug } from "@/services/scholarshipProviderApi";
import { stripHtml } from "@/services/api";
import RichText from "@/components/RichText";

function normalizeArticle(data: any): any {
  if (!data) return null;

  const isProvider =
    data.published_by !== undefined || data.image_url !== undefined;

  if (isProvider) {
    return {
      ...data,
      image: data.image_url || "",
      author: data.published_by || "Unknown",
      excerpt: data.short_desc || "",
      category: data.news_type || "News",
      date: data.publish_date || data.published_at || data.created_at || "",
    };
  }

  return {
    ...data,
    excerpt: data.excerpt || data.desc || "",
    date: data.date || data.created || "",
  };
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "Recently";

  const date = new Date(dateStr);

  if (isNaN(date.getTime())) return dateStr;

  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 0) {
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";

  if (days < 30) return `${days} days ago`;

  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} month${months > 1 ? "s" : ""} ago`;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getImageUrl(image: string | null | undefined): string | null {
  if (!image) return null;

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  return image;
}

const NewsDetailsPage: React.FC<{
  slug: string;
  /** The API record the server already fetched, so the article is in the HTML. */
  initialArticle?: any;
}> = ({ slug: id, initialArticle }) => {
  const { user, isAuthenticated } = useAuth();
  const [article, setArticle] = useState<any>(() => normalizeArticle(initialArticle));
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(!initialArticle);
  const [comments, setComments] = useState<NewsComment[]>([]);
  const [postingComment, setPostingComment] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  // Local share-total override, keyed to the article object it belongs to so a
  // stale count can never leak into a different article.
  const [shareAdj, setShareAdj] = useState<{
    source: object;
    shares: number;
  } | null>(null);

  useEffect(() => {
    if (!id) return;

    async function fetchNews() {
      const safeId = id!;
      const API_BASE =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

      try {
        if (safeId.startsWith("provider-")) {
          const slug = safeId.replace("provider-", "");
          const data = await getPublicNewsBySlug(slug).catch(() => null);
          if (data) {
            setArticle(normalizeArticle(data));
            return;
          }
        } else if (safeId.startsWith("inst-")) {
          const data = await fetchInstitutionNewsBySlug(safeId).catch(() => null);
          if (data) {
            setArticle(normalizeArticle(data));
            return;
          }
          const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
          const res = await fetch(`${API_BASE}/api/v1/institutions/public/news/${safeId.replace("inst-", "")}`).catch(() => null);
          if (res && res.ok) {
            const json = await res.json();
            if (json?.data) {
              setArticle(normalizeArticle(json.data));
              return;
            }
          }
        } else if (safeId.startsWith("edu-")) {
          const slug = safeId.replace("edu-", "");
          // If slug is purely numeric, it's a fallback ID — fetch by ID directly
          if (/^\d+$/.test(slug)) {
            const res = await fetch(
              `${API_BASE}/api/v1/education/news/${slug}`,
            );
            const json = await res.json();
            if (json?.data) {
              setArticle(normalizeArticle(json.data));
              return;
            }
          } else {
            const data = await fetchPublicNewsBySlug(safeId).catch(() => null);
            if (data) {
              setArticle(normalizeArticle(data));
              return;
            }
          }
        } else {
          const data = await fetchPublicNewsBySlug(safeId).catch(() => null);
          if (data) {
            setArticle(normalizeArticle(data));
            return;
          }
        }

        if (!initialArticle) setArticle(null);
      } catch (e) {
        console.error("Failed to fetch news:", e);
        if (!initialArticle) setArticle(null);
      } finally {
        setLoading(false);
      }
    }

    fetchNews();
  }, [id, initialArticle]);

  useEffect(() => {
    if (!article) return;
    async function fetchRelated() {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
        const [instRes, eduRes] = await Promise.all([
          fetch(`${API_BASE}/api/v1/institutions/public/news?page=1&limit=50`).catch(() => null),
          fetch(`${API_BASE}/api/v1/education/news?page=1&limit=50`).catch(() => null),
        ]);
        const instData = instRes ? await instRes.json() : null;
        const eduData = eduRes ? await eduRes.json() : null;
        const allNews: any[] = [
          ...(instData?.data?.news || []).map((n: any) => ({
            id: `inst-${n.id}`,
            slug: n.slug || `inst-${n.id}`,
            title: stripHtml(n.title || ""),
            excerpt: stripHtml(n.short_desc || ""),
            image: n.image_url || "",
            category: n.news_type || "News",
            date: n.publish_date || n.created_at || "",
            tags: n.tags || [],
            source: "inst",
          })),
          ...(eduData?.data?.news || []).map((n: any) => ({
            id: `edu-${n.id}`,
            slug: n.slug || `edu-${n.id}`,
            title: stripHtml(n.title || ""),
            excerpt: stripHtml(n.excerpt || ""),
            image: n.image || "",
            category: n.category || "News",
            date: n.date || "",
            tags: n.tags || [],
            source: "edu",
          })),
        ];
        const currentTags = (article.tags || []).map((t: string) => t.toLowerCase());
        const currentTitle = (article.title || "").toLowerCase();
        const filtered = currentTags.length > 0
          ? allNews.filter((n) => {
              if (n.id === article.id) return false;
              if ((n.title || "").toLowerCase() === currentTitle) return false;
              const nTags = (n.tags || []).map((t: string) => t.toLowerCase());
              return nTags.length > 0 && currentTags.some((t: string) => nTags.includes(t));
            }).map((n) => ({ ...n, excerpt: stripHtml(n.excerpt || "") }))
          : [];
        setRelated(filtered.slice(0, 5));
      } catch {}
    }
    fetchRelated();
  }, [article]);

  useEffect(() => {
    if (!id) return;
    fetchNewsComments(id).then((data) => {
      if (data && data.length > 0) setComments(data);
    });
  }, [id]);

  const [commentInput, setCommentInput] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    setShareUrl(window.location.href);
  }, [id]);

  const categoryUi = useMemo(() => {
    if (!article) return "Notice";
    const cat = (article.category || "").toLowerCase();
    if (["admission", "academic", "academics"].includes(cat))
      return "Admission";
    if (["scholarship"].includes(cat)) return "Scholarship";
    if (["exam", "exams", "tech"].includes(cat)) return "Exams";
    if (["news", "announcement", "announcements"].includes(cat)) return "News";
    if (["notice", "policy", "press-release", "update"].includes(cat))
      return "Notice";
    if (["event", "events", "sports"].includes(cat)) return "Events";
    if (["achievement", "achievements"].includes(cat)) return "Achievements";
    return "Others";
  }, [article]);

  const categoryBadgeClass = useMemo(() => {
    if (categoryUi === "Exams") return "bg-orange-100 text-orange-700";
    if (categoryUi === "Admission") return "bg-blue-100 text-blue-700";
    if (categoryUi === "Scholarship") return "bg-emerald-100 text-emerald-700";
    if (categoryUi === "News") return "bg-cyan-100 text-cyan-700";
    if (categoryUi === "Notice") return "bg-violet-100 text-violet-700";
    if (categoryUi === "Events") return "bg-pink-100 text-pink-700";
    if (categoryUi === "Achievements") return "bg-amber-100 text-amber-700";
    return "bg-slate-100 text-slate-700";
  }, [categoryUi]);

  const postComment = async () => {
    const text = commentInput.trim();
    if (!text || !id || !isAuthenticated) return;

    setPostingComment(true);
    try {
      const authorName = user ? `${user.first_name} ${user.last_name}` : "User";
      const avatarUrl =
        user?.image_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=random`;

      const newComment = await postNewsComment(id, {
        author: authorName,
        avatar: avatarUrl,
        message: text,
      });

      if (newComment) {
        setComments((prev) => [newComment, ...prev]);
        setCommentInput("");
      }
    } catch {
      // silently fail
    } finally {
      setPostingComment(false);
    }
  };

  // Only education news has a backend share endpoint; provider/inst variants
  // can't be incremented, so they keep sharing but show no count.
  const numericArticleId = article != null ? Number(article.id) : NaN;
  const educationNewsId =
    article != null &&
    id != null &&
    !id.startsWith("provider-") &&
    !id.startsWith("inst-") &&
    Number.isInteger(numericArticleId) &&
    numericArticleId > 0
      ? numericArticleId
      : null;

  const baseShares =
    typeof article?.shares === "number" ? article.shares : null;
  const shareCount =
    shareAdj && shareAdj.source === article ? shareAdj.shares : baseShares;
  const displayedShares =
    educationNewsId != null && shareCount != null && shareCount > 0
      ? shareCount
      : null;

  const handleShared = () => {
    if (article == null || educationNewsId == null) return;
    // Optimistic bump only when the payload actually carried a total; the
    // server response is authoritative and overwrites it either way.
    if (shareCount != null) {
      setShareAdj({ source: article, shares: shareCount + 1 });
    }
    incrementNewsShare(educationNewsId).then((newTotal) => {
      if (typeof newTotal === "number") {
        setShareAdj({ source: article, shares: newTotal });
      }
    });
  };

  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!article || !id) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center text-slate-500 font-semibold">
        Article not found.
      </div>
    );
  }

  return (
    <div className="bg-white text-gray-800 antialiased selection:bg-blue-200 selection:text-blue-900">
      <div className="max-w-350 mx-auto px-4 py-8 flex flex-col lg:flex-row gap-10 lg:gap-16">
        <main className="w-full lg:w-[68%]">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm font-medium text-gray-500 mb-6 border-b border-gray-100 pb-4">
            <span
              className={`${categoryBadgeClass} px-3 py-1 rounded-full flex items-center gap-1.5`}
            >
              <i className="fa-solid fa-graduation-cap text-sm"></i>
              {categoryUi}
            </span>

            <span className="flex items-center gap-1.5">
              <i className="fa-regular fa-clock"></i>
              <time
                dateTime={Number.isNaN(Date.parse(article.date)) ? undefined : new Date(article.date).toISOString()}
                suppressHydrationWarning
              >
                {formatDate(article.date)}
              </time>
            </span>

            {article.views > 0 && (
              <span className="hidden sm:flex items-center gap-1.5 ml-auto">
                <i className="fa-regular fa-eye"></i>
                {article.views} views
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-[2.5rem] font-bold leading-tight mb-6 text-gray-900 tracking-tight">
            {article.title}
          </h1>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4 text-sm text-gray-600 mb-8">
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-user text-gray-800"></i>

              <span>
                Published by:{" "}
                <strong className="text-gray-900 font-semibold">
                  {article.author}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-calendar text-gray-800"></i>

                <span>
                  Latest Update:{" "}
                  <strong className="text-gray-900 font-semibold">
                    {formatDate(article.date)}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="shrink-0 flex items-center gap-2 rounded-md border border-gray-200 bg-white p-2 text-gray-700 transition-colors hover:bg-gray-50"
                aria-label={
                  displayedShares != null
                    ? `Share article, ${displayedShares} share${displayedShares === 1 ? "" : "s"}`
                    : "Share article"
                }
              >
                <i className="fa-solid fa-share-nodes"></i>
                <span className="text-sm font-medium">Share</span>
                {displayedShares != null && (
                  <span className="border-l border-gray-200 pl-2 text-sm font-semibold text-blue-600 tabular-nums">
                    {displayedShares}
                  </span>
                )}
              </button>
            </div>
          </div>

          {getImageUrl(article.image) && (
            <div className="mb-8 rounded-xl overflow-hidden border border-gray-100">
              <img
                src={getImageUrl(article.image)!}
                alt={article.title}
                className="w-full h-auto max-h-[450px] object-cover hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          )}

          {article.excerpt && (
            <div className="max-w-none bg-blue-50 border-l-[3px] border-blue-500 p-5 md:p-6 rounded-r-xl mb-10">
              <RichText html={article.excerpt} />
            </div>
          )}

          <div className="mb-12 overflow-x-auto">
            <RichText
              html={article.content || article.excerpt || ""}
            />
          </div>

          <hr className="border-gray-100 mb-8" />

          <div className="mb-10">
            <h3 className="text-lg font-bold mb-4 text-gray-900">Tags:</h3>

            <div className="flex flex-wrap gap-2.5">
              {Array.from(
                new Set<string>(
                  (article.tags || []).flatMap((tag: unknown) =>
                    typeof tag === "string"
                      ? tag.split(/\s+/).map((t) => t.replace(/^#+/, "")).filter(Boolean)
                      : [],
                  ),
                ),
              ).map((tag) => (
                <Link
                  key={tag}
                  href={`/news?tag=${encodeURIComponent(tag)}`}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </div>

          <section className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <i className="fa-solid fa-comments text-blue-600 text-2xl"></i>

              <h2 className="text-2xl font-bold text-gray-900">
                Comments & Discussion
              </h2>
            </div>

            <div className="mb-8 bg-white border border-gray-200 rounded-xl overflow-hidden focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
              <textarea
                value={commentInput}
                onChange={(event) => setCommentInput(event.target.value)}
                rows={4}
                className="w-full p-4 outline-none resize-y text-gray-700 placeholder-gray-400"
                placeholder={
                  isAuthenticated
                    ? "Join the discussion..."
                    : "Log in to comment..."
                }
                readOnly={!isAuthenticated}
              ></textarea>

              <div className="bg-gray-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-gray-100">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <i className="fa-solid fa-circle-info text-gray-400"></i>

                  <span>Please keep comments respectful</span>
                </div>

                {isAuthenticated ? (
                  <button
                    onClick={postComment}
                    disabled={postingComment || !commentInput.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors active:scale-95"
                  >
                    {postingComment ? "Posting..." : "Post Comment"}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors"
                  >
                    Log in to Comment
                  </Link>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {comments.map((comment) => (
                <div key={comment.id}>
                  <div className="border border-gray-200 rounded-xl p-5 bg-white">
                    <div className="flex items-start gap-3 mb-3">
                      <div
                        className={`w-10 h-10 rounded-full ${
                          comment.author.startsWith("You")
                            ? "bg-green-100 text-green-600"
                            : "bg-blue-100 text-blue-600"
                        } flex items-center justify-center font-bold text-sm shrink-0`}
                      >
                        {comment.avatar}
                      </div>

                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">
                          {comment.author}
                        </h4>

                        <span className="text-xs text-gray-500">
                          {comment.time}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-700 text-sm leading-relaxed mb-4 whitespace-pre-wrap">
                      {comment.message}
                    </p>

                    <div className="flex items-center gap-4 text-xs font-medium text-gray-500">
                      <button className="flex items-center gap-1 hover:text-blue-600 transition-colors">
                        <i className="fa-regular fa-heart"></i>
                        {comment.likes}
                      </button>

                      <button className="flex items-center gap-1 hover:text-blue-600 transition-colors">
                        <i className="fa-regular fa-comment"></i>
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        <aside className="w-full lg:w-[32%] lg:max-w-[400px]">
          <div className="lg:sticky lg:top-8">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-200 pb-3">
              <i className="fa-regular fa-newspaper text-blue-600 text-[1.2rem]"></i>

              <h2 className="text-xl font-bold text-gray-900">
                Related Articles
              </h2>
            </div>

            <div className="flex overflow-x-auto gap-4 pb-4 lg:pb-0 lg:block lg:space-y-6 lg:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
              {related.length > 0 ? (
                related.map((rel, idx) => {
                  const relCat = (rel.category || "").toLowerCase();
                  const relCategoryUi = [
                    "admission",
                    "academic",
                    "academics",
                  ].includes(relCat)
                    ? "Admission"
                    : ["scholarship"].includes(relCat)
                      ? "Scholarship"
                      : ["exam", "exams", "tech"].includes(relCat)
                        ? "Exams"
                        : ["news", "announcement", "announcements"].includes(
                              relCat,
                            )
                          ? "News"
                          : [
                                "notice",
                                "policy",
                                "press-release",
                                "update",
                              ].includes(relCat)
                            ? "Notice"
                            : ["event", "events", "sports"].includes(relCat)
                              ? "Events"
                              : ["achievement", "achievements"].includes(relCat)
                                ? "Achievements"
                                : "Others";

                  const relBadge =
                    relCategoryUi === "Exams"
                      ? "bg-orange-100 text-orange-700"
                      : relCategoryUi === "Admission"
                        ? "bg-blue-100 text-blue-700"
                        : relCategoryUi === "Scholarship"
                          ? "bg-emerald-100 text-emerald-700"
                          : relCategoryUi === "News"
                            ? "bg-cyan-100 text-cyan-700"
                            : relCategoryUi === "Notice"
                              ? "bg-violet-100 text-violet-700"
                              : relCategoryUi === "Events"
                                ? "bg-pink-100 text-pink-700"
                                : relCategoryUi === "Achievements"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-700";

                  return (
                    <div key={rel.id} className="min-w-[260px] sm:min-w-0 shrink-0 lg:shrink snap-start">
                      <Link
                        href={`/news/${(rel as any).slug || rel.id}`}
                        className="group cursor-pointer block"
                      >
                        {getImageUrl(rel.image) && (
                          <div className="rounded-xl overflow-hidden mb-3">
                            <img
                              src={getImageUrl(rel.image)!}
                              alt={rel.title}
                              className="w-full h-[120px] sm:h-[150px] object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`${relBadge} text-[11px] font-bold px-2.5 py-0.5 rounded-full tracking-wide uppercase`}
                          >
                            {relCategoryUi}
                          </span>

                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <i className="fa-regular fa-clock"></i>

                            {formatDate(rel.date)}
                          </span>
                        </div>

                        <h3 className="font-bold text-[1.1rem] leading-snug text-gray-900 group-hover:text-blue-600 transition-colors mb-2">
                          {rel.title}
                        </h3>

                        <p className="text-sm text-gray-600 line-clamp-2 overflow-hidden break-words">
                          {rel.excerpt}
                        </p>
                      </Link>

                      {idx !== related.length - 1 && (
                        <hr className="border-gray-100 mt-6 hidden lg:block" />
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-gray-500">
                  No related articles found.
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
      <ShareCollegeModal
        collegeName={article.title}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        shareUrl={shareUrl}
        shareTitle={article.title}
        shareText={
          article.excerpt ||
          `Check out this article on Studsphere: ${article.title}`
        }
        onShare={handleShared}
      />
    </div>
  );
};

export default NewsDetailsPage;
