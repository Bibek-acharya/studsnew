"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { faqApi } from "@/services/faq.api";
import { supportApi, type SupportTicketDetail, type SupportTicketSummary } from "@/services/support.api";
import { useAuth } from "@/services/AuthContext";
import { Toast } from "@/components/ui/Toast";
import { buildFaqModel, filterFaqs, type FaqModel, type TopicKey } from "./helpTopics";
import { supportErrorMessage, topicLabel } from "./supportHelpers";
import { btnGhost, card } from "./helpStyles";
import TopicGrid from "./TopicGrid";
import FaqList from "./FaqList";
import TicketList from "./TicketList";
import NewTicketDrawer from "./NewTicketDrawer";
import TicketThread from "./TicketThread";

const COUNSELLING_HREF = "/user/dashboard/counselling";
const MESSAGES_HREF = "/user/dashboard/chat";

function ActionIcon({ path, fg, bg }: { path: string; fg: string; bg: string }) {
  return (
    <span
      className="flex h-11 w-11 items-center justify-center rounded-xl"
      style={{ color: fg, background: bg }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

export default function HelpPage() {
  const { user } = useAuth();

  const [faq, setFaq] = useState<FaqModel>({ items: [], counts: {} });
  const [faqLoading, setFaqLoading] = useState(true);
  const [faqError, setFaqError] = useState<string | null>(null);

  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [tab, setTab] = useState<0 | 1>(0);

  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<TopicKey | "">("");

  // null = closed; otherwise the pre-selected topic ("" for none).
  const [draftTopic, setDraftTopic] = useState<string | null>(null);
  const [thread, setThread] = useState<SupportTicketSummary | null>(null);

  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bumping a key re-runs its fetch effect; state is only set in promise callbacks.
  const [faqKey, setFaqKey] = useState(0);
  const [ticketsKey, setTicketsKey] = useState(0);

  useEffect(() => {
    let alive = true;
    faqApi
      .getFAQCategories()
      .then((res) => {
        if (!alive) return;
        setFaq(buildFaqModel(res.data ?? []));
        setFaqError(null);
      })
      .catch(() => alive && setFaqError("We couldn’t load help articles."))
      .finally(() => alive && setFaqLoading(false));
    return () => {
      alive = false;
    };
  }, [faqKey]);

  useEffect(() => {
    let alive = true;
    supportApi
      .list()
      .then((list) => {
        if (!alive) return;
        setTickets(list ?? []);
        setTicketsError(null);
      })
      .catch((err) => alive && setTicketsError(supportErrorMessage(err, "We couldn’t load your requests.")))
      .finally(() => alive && setTicketsLoading(false));
    return () => {
      alive = false;
    };
  }, [ticketsKey]);

  const retryFaq = () => {
    setFaqLoading(true);
    setFaqError(null);
    setFaqKey((k) => k + 1);
  };

  const retryTickets = () => {
    setTicketsLoading(true);
    setTicketsError(null);
    setTicketsKey((k) => k + 1);
  };

  /** Quiet refresh (keeps the current list on screen while it reloads). */
  const refreshTickets = useCallback(() => setTicketsKey((k) => k + 1), []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  };

  const shownFaqs = useMemo(() => filterFaqs(faq.items, topic, query), [faq.items, topic, query]);
  const q = query.trim();
  const filtered = !!(topic || q);
  const faqTitle = topic
    ? topicLabel(topic)
    : q
      ? `Results for “${q}”`
      : "Frequently asked questions";

  const clearFilter = () => {
    setTopic("");
    setQuery("");
  };

  const pickTopic = (key: TopicKey | "") => {
    setTopic(key);
    setQuery("");
  };

  const openNew = () => setDraftTopic("");
  const reportProblem = () => setDraftTopic("resources");

  const onCreated = (ticket: SupportTicketDetail) => {
    setDraftTopic(null);
    setTab(0);
    showToast(`Ticket ${ticket.code} created`);
    refreshTickets();
  };

  const firstName = user?.first_name?.trim();

  return (
    <div className="text-[#0B1035]">
      <div className="mb-6 flex flex-col justify-between sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-gray-800">Help & Support</h1>
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-500 sm:mt-0">
          <span>Dashboard</span>
          <span>-</span>
          <span className="font-medium text-gray-800">Help & Support</span>
        </div>
      </div>

      <div className="flex flex-col gap-[26px]">
        <section className="flex flex-col gap-4 rounded-2xl bg-[#0000F0] px-5 py-6 text-white sm:px-8 sm:py-[30px]">
          <div className="flex flex-col gap-1">
            <h2 className="text-[22px] font-bold sm:text-2xl">
              {firstName ? `How can we help, ${firstName}?` : "How can we help?"}
            </h2>
            <p className="text-[15px] text-[#E3E6FF]">
              Search answers about your account, study resources, mock tests and more.
            </p>
          </div>
          <label htmlFor="help-search" className="sr-only">
            Search help
          </label>
          <div className="flex h-[50px] max-w-[640px] items-center gap-[10px] rounded-xl bg-white px-4 text-[#8A90A8] focus-within:ring-2 focus-within:ring-white/70">
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
            <input
              id="help-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. reset password, download notes, retake a test"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-[#0B1035] placeholder:text-[#8A90A8] focus:outline-none"
            />
          </div>
        </section>

        <div className="flex flex-wrap gap-4">
          <section className={`${card} flex flex-[1_1_230px] flex-col gap-[10px] p-5`}>
            <ActionIcon path="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" fg="#0000F0" bg="#EEF0FF" />
            <h3 className="text-base font-bold">Create a support ticket</h3>
            <p className="flex-1 text-sm leading-normal text-[#5B6178]">
              Tell us what’s wrong. We reply in Notifications and by email.
            </p>
            <button type="button" onClick={openNew} className={`${btnGhost} h-10 self-start`}>
              Create a ticket
            </button>
          </section>
          <section className={`${card} flex flex-[1_1_230px] flex-col gap-[10px] p-5`}>
            <ActionIcon path="M12 3 2 21h20zM12 10v5M12 18h.01" fg="#B91C1C" bg="#FDECEC" />
            <h3 className="text-base font-bold">Report a problem</h3>
            <p className="flex-1 text-sm leading-normal text-[#5B6178]">
              A broken file, a wrong answer in a test, or something that isn’t working.
            </p>
            <button type="button" onClick={reportProblem} className={`${btnGhost} h-10 self-start`}>
              Report a problem
            </button>
          </section>
          <section className={`${card} flex flex-[1_1_230px] flex-col gap-[10px] p-5`}>
            <ActionIcon path="M4 5h16v11H9l-5 4z" fg="#15803D" bg="#E7F6EC" />
            <h3 className="text-base font-bold">Ask a counsellor</h3>
            <p className="flex-1 text-sm leading-normal text-[#5B6178]">
              Questions about colleges, courses or scholarships? Message a counsellor.
            </p>
            <Link href={MESSAGES_HREF} className={`${btnGhost} h-10 self-start`}>
              Open messages
            </Link>
          </section>
        </div>

        <TopicGrid counts={faq.counts} selected={topic} onPick={pickTopic} loading={faqLoading} />

        <div className="flex flex-wrap items-start gap-[22px]">
          <FaqList
            title={faqTitle}
            items={shownFaqs}
            filtered={filtered}
            loading={faqLoading}
            error={faqError}
            onRetry={retryFaq}
            onClearFilter={clearFilter}
            onCreateTicket={openNew}
          />

          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <TicketList
              tickets={tickets}
              loading={ticketsLoading}
              error={ticketsError}
              onRetry={retryTickets}
              onNew={openNew}
              onOpen={setThread}
              tab={tab}
              onTab={setTab}
            />
            <section className="flex flex-col gap-[10px] rounded-[14px] bg-[#E7F6EC] p-5">
              <span className="text-[15px] font-bold text-[#14532D]">Feeling stressed about exams?</span>
              <span className="text-sm leading-normal text-[#166534]">
                You don’t have to handle it alone. A counsellor can help you plan your studies and talk things
                through.
              </span>
              <Link
                href={COUNSELLING_HREF}
                className="inline-flex h-10 items-center justify-center self-start whitespace-nowrap rounded-[10px] bg-[#15803D] px-[18px] text-sm font-semibold text-white hover:bg-[#126B33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
              >
                Talk to a counsellor
              </Link>
            </section>
          </div>
        </div>
      </div>

      {draftTopic !== null && (
        <NewTicketDrawer
          initialTopic={draftTopic}
          onClose={() => setDraftTopic(null)}
          onCreated={onCreated}
        />
      )}
      {thread && (
        <TicketThread ticket={thread} onClose={() => setThread(null)} onChanged={refreshTickets} />
      )}

      <div role="status" aria-live="polite">
        <Toast message={toast} />
      </div>
    </div>
  );
}
