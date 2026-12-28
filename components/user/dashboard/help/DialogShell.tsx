"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DialogShellProps {
  titleId: string;
  /** Omit to drop the header bar; the children then hold the titleId heading. */
  title?: ReactNode;
  onClose: () => void;
  /** Element to focus when the dialog opens; defaults to the first focusable control. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** While true, Escape, the backdrop and the close button do nothing (e.g. mid-submit). */
  locked?: boolean;
  footer?: ReactNode;
  /** `wide` fits a table; `side` is a full-height panel on the right. */
  size?: "wide" | "side";
  children: ReactNode;
}

/**
 * Modal dialog used by the ticket form and ticket thread. Moves focus in on open,
 * keeps Tab inside, closes on Escape, and restores focus to the opener on close.
 */
export default function DialogShell({
  titleId,
  title,
  onClose,
  initialFocusRef,
  locked = false,
  footer,
  size,
  children,
}: DialogShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const lockedRef = useRef(locked);

  useEffect(() => {
    closeRef.current = onClose;
    lockedRef.current = locked;
  }, [onClose, locked]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const target =
      initialFocusRef?.current ?? panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
    target?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (!lockedRef.current) closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const nodes = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus();
    };
    // Run once per mount: the dialog is mounted only while open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-[rgba(11,16,53,0.5)] ${size === "side" ? "justify-end" : "items-center justify-center p-4"}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex w-full flex-col overflow-hidden bg-white text-[#0B1035] shadow-[0_30px_80px_rgba(11,16,53,0.35)] outline-none ${
          size === "side"
            ? "h-dvh max-w-[640px]"
            : `max-h-[calc(100dvh-32px)] rounded-[18px] ${size === "wide" ? "max-w-[820px]" : "max-w-[540px]"}`
        }`}
      >
        {title && <div className="flex items-center gap-3 border-b border-[#E4E7F2] py-[14px] pl-5 pr-4 pt-5 sm:pl-6">
          <div className="min-w-0 flex-1">{title}</div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={locked}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[#0B1035] hover:bg-[#F6F7FB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>}
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-[14px] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-[10px] border-t border-[#E4E7F2] px-5 pb-5 pt-[14px] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
