"use client";

import type { MouseEvent } from "react";
import { Archive, X } from "lucide-react";
import type { NotificationItem } from "@/features/notifications/types";
import { resolveIcon } from "@/components/notifications/icons";
import { iconKeyFor, relativeTime, toneFor } from "./notificationHelpers";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000F0] focus-visible:ring-offset-2";
const textAction = `h-[34px] whitespace-nowrap rounded-lg px-[10px] text-[13px] font-semibold text-[#2563EB] hover:bg-[#F6F7FB] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const iconAction = `flex h-[34px] w-[34px] items-center justify-center rounded-lg text-[#8A90A8] hover:bg-[#F6F7FB] hover:text-[#0B1035] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

interface NotificationRowProps {
  item: NotificationItem;
  now: Date;
  /** Dashboard route for the row, or null for a non-clickable row. */
  route?: string | null;
  busy?: boolean;
  onOpen?: (item: NotificationItem, route: string, e: MouseEvent<HTMLAnchorElement>) => void;
  onToggleRead?: (item: NotificationItem) => void;
  onArchive?: (item: NotificationItem) => void;
  onRemove?: (item: NotificationItem) => void;
  onUnarchive?: (item: NotificationItem) => void;
}

export default function NotificationRow({
  item,
  now,
  route = null,
  busy = false,
  onOpen,
  onToggleRead,
  onArchive,
  onRemove,
  onUnarchive,
}: NotificationRowProps) {
  const unread = !item.read_at;
  const { icon: Icon } = resolveIcon(item.category, item.event_key);
  const tone = toneFor(iconKeyFor(item.category, item.event_key));
  const titleId = `notif-${item.id}-title`;
  const when = relativeTime(item.created_at, now);

  const content = (
    <>
      <span
        id={titleId}
        className={`flex items-center gap-2 break-words text-[15px] text-[#0B1035] ${unread ? "font-bold" : "font-semibold"}`}
      >
        <span className="min-w-0">{item.title}</span>
        {unread && (
          <>
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#0000F0]" />
            <span className="sr-only">(unread)</span>
          </>
        )}
      </span>
      {item.body && <span className="break-words text-sm leading-normal text-[#5B6178]">{item.body}</span>}
      {when && (
        <time dateTime={item.created_at} className="text-xs text-[#8A90A8]">
          {when}
        </time>
      )}
    </>
  );

  const mainClass = "flex min-w-0 flex-1 flex-col gap-[3px] text-left";

  return (
    <li
      data-notification-id={item.id}
      className={`flex flex-wrap items-start gap-x-[14px] gap-y-2 border-b border-[#EEF0F6] px-4 py-4 last:border-b-0 sm:flex-nowrap sm:px-5 ${unread ? "bg-[#F6F7FF]" : "bg-white"}`}
    >
      <span
        aria-hidden="true"
        className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full"
        style={{ color: tone.fg, background: tone.bg }}
      >
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>

      {route && onOpen ? (
        <a
          href={route}
          onClick={(e) => onOpen(item, route, e)}
          className={`${mainClass} rounded-md ${focusRing}`}
        >
          {content}
        </a>
      ) : (
        <div className={mainClass}>{content}</div>
      )}

      <div className="flex basis-full shrink-0 justify-end gap-1 sm:basis-auto">
        {onToggleRead && (
          <button
            type="button"
            onClick={() => onToggleRead(item)}
            disabled={busy}
            aria-describedby={titleId}
            className={textAction}
          >
            {unread ? "Mark as read" : "Mark as unread"}
          </button>
        )}
        {onUnarchive && (
          <button
            type="button"
            onClick={() => onUnarchive(item)}
            disabled={busy}
            aria-describedby={titleId}
            className={textAction}
          >
            Unarchive
          </button>
        )}
        {onArchive && (
          <button
            type="button"
            onClick={() => onArchive(item)}
            disabled={busy}
            aria-label="Archive notification"
            aria-describedby={titleId}
            title="Archive"
            className={iconAction}
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item)}
            disabled={busy}
            aria-label="Delete notification"
            aria-describedby={titleId}
            title="Delete"
            className={iconAction}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}
