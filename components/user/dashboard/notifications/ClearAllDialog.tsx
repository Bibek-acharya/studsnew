"use client";

import { useRef } from "react";
import DialogShell from "../help/DialogShell";
import { btnGhost } from "../help/helpStyles";

const btnDanger =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#B91C1C] px-[18px] text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

interface ClearAllDialogProps {
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Confirm step for "Clear all": permanent, and archived notifications are left alone. */
export default function ClearAllDialog({ pending, onCancel, onConfirm }: ClearAllDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <DialogShell
      titleId="notif-clear-title"
      title={
        <h2 id="notif-clear-title" className="text-lg font-bold">
          Clear all notifications?
        </h2>
      }
      onClose={onCancel}
      initialFocusRef={cancelRef}
      locked={pending}
      footer={
        <>
          <button ref={cancelRef} type="button" onClick={onCancel} disabled={pending} className={btnGhost}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={pending} className={btnDanger}>
            {pending ? "Clearing…" : "Clear all"}
          </button>
        </>
      }
    >
      <p id="notif-clear-desc" className="text-[15px] leading-relaxed text-[#5B6178]">
        This permanently deletes every notification in your inbox and can’t be undone. Archived
        notifications are kept.
      </p>
    </DialogShell>
  );
}
