"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/services/AuthContext";
import UploadDialog from "./UploadDialog";
import type { UploadKind } from "./uploadConfig";

/**
 * A button that opens the upload dialog, for server-rendered pages (the landing)
 * that cannot hold the dialog's state themselves. A signed-out visitor is sent to
 * log in, since a submission is tied to an account.
 */
export default function UploadNotesButton({
  kind = "study-notes",
  className,
  children,
}: {
  kind?: UploadKind;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => (user ? setOpen(true) : router.push("/login"))}
      >
        {children}
      </button>
      {open && (
        <UploadDialog
          kind={kind}
          onClose={() => setOpen(false)}
          onSaved={() => {}}
        />
      )}
    </>
  );
}
