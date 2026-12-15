"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { notificationClient } from "@/services/notificationClient";
import { toNotificationItem, type NotificationItem } from "@/features/notifications/types";
import RetryError from "../help/RetryError";
import { btnLink, card } from "../help/helpStyles";
import NotificationRow from "./NotificationRow";
import { ARCHIVED_EMPTY } from "./notificationHelpers";
import { EmptyPanel, RowsSkeleton } from "./NotificationStates";

const ARCHIVED_LIMIT = 50;

interface ArchivedViewProps {
  now: Date;
  onBack: () => void;
  /** Runs the unarchive through the page's in-flight guard; resolves true on success. */
  onUnarchive: (item: NotificationItem) => Promise<boolean>;
  isBusy: (key: string) => boolean;
}

export default function ArchivedView({ now, onBack, onUnarchive, isBusy }: ArchivedViewProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // The inbox is fetched client-side with the student's session token, like the shared hook.
  useEffect(() => {
    let alive = true;
    notificationClient
      .listNotifications(1, { archived: true, limit: ARCHIVED_LIMIT })
      .then((res) => {
        if (!alive) return;
        setItems((res.data?.notifications ?? []).map(toNotificationItem));
        setError(null);
      })
      .catch(() => alive && setError("We couldn’t load archived notifications."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const unarchive = async (item: NotificationItem) => {
    if (await onUnarchive(item)) {
      setItems((prev) => prev.filter((n) => n.id !== item.id));
    }
  };

  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-[17px] font-bold text-[#0B1035] outline-none">
          Archived notifications
        </h2>
        <button type="button" onClick={onBack} className={`${btnLink} inline-flex items-center gap-1.5`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to notifications
        </button>
      </div>

      <section aria-label="Archived notifications" className={`${card} overflow-hidden`}>
        {loading ? (
          <RowsSkeleton />
        ) : error ? (
          <RetryError message={error} onRetry={retry} />
        ) : items.length === 0 ? (
          <EmptyPanel copy={ARCHIVED_EMPTY} />
        ) : (
          <ul className="m-0 list-none p-0">
            {items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                now={now}
                busy={isBusy(`unarchive:${item.id}`)}
                onUnarchive={unarchive}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
