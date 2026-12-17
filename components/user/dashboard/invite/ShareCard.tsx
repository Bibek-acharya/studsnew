"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { COPY } from "@/components/coins/referralView";
import { btnGhost, btnPrimary, card, fieldInput } from "../help/helpStyles";

/**
 * `navigator.clipboard` is missing on insecure origins and throws when
 * permission is denied, hence the textarea fallback.
 */
async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the textarea path.
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

// lucide dropped its brand icons.
function Facebook({ className }: { className?: string; "aria-hidden"?: "true" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z" />
    </svg>
  );
}

export default function ShareCard({ code, link }: { code: string; link: string }) {
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async (value: string, done: string) => {
    const ok = await copyText(value);
    setStatus(ok ? done : "Copying didn’t work. Select the text and copy it.");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 4000);
  };

  // The link is the server's, verbatim; with none there is nothing to share.
  const message = COPY.shareMessage.replace("{CODE}", () => code).replace("{LINK}", () => link);
  const text = encodeURIComponent(message);
  const targets = [
    { label: COPY.shareWhatsApp, Icon: MessageCircle, color: "text-[#16A34A]", href: `https://wa.me/?text=${text}`, external: true },
    { label: COPY.shareViber, Icon: Phone, color: "text-[#7360F2]", href: `viber://chat?text=${text}`, external: true },
    { label: COPY.shareFacebook, Icon: Facebook, color: "text-[#1D4ED8]", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`, external: true },
    { label: COPY.shareEmail, Icon: Mail, color: "text-[#B45309]", href: `mailto:?subject=${encodeURIComponent("Join me on StudSphere")}&body=${text}`, external: false },
  ];
  const targetClass = `${btnGhost} !px-4`;

  return (
    <section
      aria-labelledby="invite-share-h"
      className={`${card} flex min-w-0 flex-[1_1_100%] flex-col gap-[14px] p-5 sm:px-6 lg:flex-[1_1_380px]`}
    >
      <h2 id="invite-share-h" className="text-lg font-bold">
        Share your link
      </h2>
      {!link && (
        <p className="text-sm leading-normal text-[#5B6178]">
          Your invite link isn’t ready yet. It will appear here once your referral code has been set
          up, so please check back later.
        </p>
      )}
      <div className="flex gap-[10px]">
        <label htmlFor="invite-link" className="sr-only">
          Invite link
        </label>
        <input
          id="invite-link"
          type="text"
          readOnly
          disabled={!link}
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          className={`${fieldInput} h-[46px] min-w-0 !bg-[#F6F7FB]`}
        />
        <button
          type="button"
          disabled={!link}
          onClick={() => void copy(link, "Invite link copied")}
          className={`${btnPrimary} !h-[46px] shrink-0`}
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copy
        </button>
      </div>
      <div className="flex flex-wrap gap-[10px]">
        {targets.map(({ label, Icon, color, href, external }) =>
          link ? (
            <a
              key={label}
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={targetClass}
            >
              <Icon className={`h-[18px] w-[18px] ${color}`} aria-hidden="true" />
              {label}
            </a>
          ) : (
            <button key={label} type="button" disabled className={targetClass}>
              <Icon className={`h-[18px] w-[18px] ${color}`} aria-hidden="true" />
              {label}
            </button>
          ),
        )}
      </div>
      {code && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#5B6178]">
          <span>{COPY.codeLabel}</span>
          <code className="select-all break-all rounded-lg bg-[#F6F7FB] px-2.5 py-1.5 font-mono font-bold tracking-[0.12em] text-[#0B1035]">
            {code}
          </code>
          <button
            type="button"
            onClick={() => void copy(code, "Referral code copied")}
            className={`${btnGhost} !h-9 !px-3`}
          >
            {COPY.copy}
          </button>
        </div>
      )}
      <p role="status" aria-live="polite" className={status ? "text-[13px] text-[#5B6178]" : "sr-only"}>
        {status}
      </p>
    </section>
  );
}
