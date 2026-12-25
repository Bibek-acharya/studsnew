"use client";

import { useMemo } from "react";
import {
  Calendar,
  CheckCircle,
  ExternalLink,
  Users,
  FileText,
} from "lucide-react";

const decodeEntities = (text: string) => {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
};

const stripHtml = (html: string) => {
  if (!html) return "";
  return decodeEntities(html.replace(/<[^>]*>/g, ""));
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

export default function NewsTab({ scholarship, providerNews }: { scholarship: any; providerNews: any[] }) {
  const data = useMemo(() => {
    const items: any[] = [];
    items.push(
      ...providerNews
        .filter((n: any) => n.news_type?.toLowerCase() !== "achievement")
        .map((n: any) => ({
          title: n.title,
          description: stripHtml(n.short_desc || n.content || "").substring(0, 150),
          category: n.news_type || "Notice",
          date: n.publish_date || n.created_at?.split("T")[0] || "",
          link: n.id ? `/news/${n.slug || `provider-${n.id}`}` : "#",
          image_url: n.image_url,
          _src: "provider",
        })),
    );
    if (scholarship.news_items?.length) {
      items.push(
        ...scholarship.news_items
          .filter((item: any) => item.category?.toLowerCase() !== "achievement")
          .map((item: any) => ({
            title: item.title,
            description: stripHtml(item.description || ""),
            category: item.category,
            date: item.date,
            link: item.link || "#",
            _src: "embedded",
          })),
      );
    }
    return items.length > 0 ? items.slice(0, 6) : null;
  }, [providerNews, scholarship.news_items]);

  if (!data) return null;

  const gradients = [
    "from-blue-500 to-blue-600",
    "from-green-500 to-green-600",
    "from-purple-500 to-purple-600",
    "from-orange-500 to-orange-600",
  ];
  const badgeColors = [
    "bg-blue-50 text-blue-600",
    "bg-green-50 text-green-600",
    "bg-purple-50 text-purple-600",
    "bg-orange-50 text-orange-600",
  ];
  const icons = [
    <FileText size={80} className="text-white/90" />,
    <CheckCircle size={80} className="text-white/90" />,
    <Users size={80} className="text-white/90" />,
    <Calendar size={80} className="text-white/90" />,
  ];
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-[20px] font-bold text-gray-900">News & Notice</h2>
        <p className="mt-1 text-[14px] text-gray-500">
          Stay updated with our latest announcements and stories
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {data.map((item, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-md border border-gray-100 bg-white"
          >
            <div className="p-4 pb-0">
              {item.image_url ? (
                <div className="h-40 overflow-hidden rounded-md">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`flex h-40 items-center justify-center rounded-md bg-gradient-to-br ${gradients[i % gradients.length]} overflow-hidden`}
                >
                  {icons[i % icons.length]}
                </div>
              )}
            </div>
            <div className="p-5">
              <div className="mb-3">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold ${badgeColors[i % badgeColors.length]}`}
                >
                  {item.category || "Notice"}
                </span>
              </div>
              <h3 className="mb-2 text-[16px] font-bold text-gray-900">
                {item.title}
              </h3>
              <p className="mb-4 text-[13px] text-gray-600 line-clamp-2">
                {item.description}
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
                  <Calendar size={16} />
                  <span>{formatDate(item.date)}</span>
                </div>
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[13px] font-bold text-blue-600 hover:text-blue-700"
                  >
                    Read More <ExternalLink size={16} />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
