"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { chipLabel, cleanAnswer } from "./formatAnswer";
import remarkGfm from "remark-gfm";
import {
  streamSphereAIChat,
  sendSphereAIFeedback,
  type SphereAIMessage,
  type SphereAISource,
} from "@/services/api";
import GuidedFlow, { type GuidedFlowStep } from "./GuidedFlow";

interface Message {
  role: "user" | "ai" | "error";
  text: string;
  streaming?: boolean;
  stopped?: boolean;
  /** Pages for the sources the answer cites, shown as chips below it. */
  sources?: SphereAISource[];
  /** The question a Retry on an error entry should send again. */
  retryQuestion?: string;
  /** The thumbs rating already recorded for this answer, if any. */
  feedback?: "up" | "down";
}

const quickCards = [
  {
    icon: "fa-graduation-cap",
    color: "text-green-500",
    label: "Find Colleges",
    desc: "Get personalised college recommendations.",
    prompt:
      "Help me find the best colleges in Nepal for my studies. Ask me about my level and course interest.",
  },
  {
    icon: "fa-code",
    color: "text-[#0000ff]",
    label: "Explore Courses",
    desc: "Compare courses and career scope.",
    prompt:
      "I want to explore courses available in Nepal. What are the most in-demand fields and which programs should I consider?",
  },
  {
    icon: "fa-award",
    color: "text-purple-500",
    label: "Scholarships",
    desc: "Discover scholarships you qualify for.",
    prompt:
      "What scholarships are currently available on StudSphere? Help me find ones I might qualify for based on my profile.",
  },
  {
    icon: "fa-scale-balanced",
    color: "text-orange-500",
    label: "Compare",
    desc: "Side-by-side comparison of options.",
    prompt:
      "I want to compare colleges or courses. Walk me through what to consider and how StudSphere can help.",
  },
  {
    icon: "fa-headset",
    color: "text-cyan-500",
    label: "Counselling",
    desc: "Talk to a counsellor for guidance.",
    prompt:
      "I'd like to talk to a counsellor. What does StudSphere's counselling service offer and how do I book a session?",
  },
];

// The questions the Find Colleges card asks before sending anything.
const findCollegesSteps: GuidedFlowStep[] = [
  { key: "level", options: ["+2", "Bachelor", "Master"] },
  { key: "course", options: ["BSc CSIT", "BBA", "BE Civil"] },
  { key: "district", options: ["Kathmandu", "Lalitpur", "Pokhara"] },
];

const STORAGE_KEY = "studsphere_ai_chat_v1";
const MAX_PERSISTED_MESSAGES = 50;

const SphereAIPage: React.FC = () => {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [status, setStatus] = useState("");
  const [findCollegesOpen, setFindCollegesOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const typerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bufferRef = useRef("");
  const doneRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 30);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming, scrollToBottom]);

  useEffect(
    () => () => {
      abortRef.current?.();
      if (typerRef.current) clearInterval(typerRef.current);
    },
    [],
  );

  // Bring back the last conversation, if any, once the page mounts. Doing it
  // after mount (not in a useState initialiser) keeps server and client markup
  // identical during hydration, so the one-time setState is intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return;
      const restored = parsed
        .filter(
          (m): m is Message =>
            !!m &&
            typeof m.text === "string" &&
            (m.role === "user" || m.role === "ai" || m.role === "error"),
        )
        .slice(-MAX_PERSISTED_MESSAGES);
      if (restored.length === 0) return;
      setMessages(restored);
      setChatStarted(true);
    } catch {
      // Unreadable storage: start with an empty chat.
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Keep the conversation for the next visit, but never a half-written answer.
  useEffect(() => {
    if (isStreaming || messages.length === 0) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.slice(-MAX_PERSISTED_MESSAGES)),
      );
    } catch {
      // Storage unavailable or full: persistence is best-effort.
    }
  }, [messages, isStreaming]);

  const appendToStreamingMsg = useCallback((chunk: string) => {
    setMessages((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === "ai" && next[i].streaming) {
          next[i] = { ...next[i], text: next[i].text + chunk };
          break;
        }
      }
      return next;
    });
  }, []);

  const finalizeStream = useCallback(() => {
    setMessages((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === "ai" && next[i].streaming) {
          next[i] = { ...next[i], streaming: false };
          break;
        }
      }
      return next;
    });
    setIsStreaming(false);
    abortRef.current = null;
  }, []);

  const stopTypewriter = () => {
    if (typerRef.current) {
      clearInterval(typerRef.current);
      typerRef.current = null;
    }
  };

  const flushAndFinalize = useCallback(() => {
    stopTypewriter();
    const rest = bufferRef.current;
    bufferRef.current = "";
    if (rest) appendToStreamingMsg(rest);
    finalizeStream();
  }, [appendToStreamingMsg, finalizeStream]);

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      setHasError(false);
      setStatus("");
      setChatStarted(true);

      const userMsg: Message = { role: "user", text: trimmed };
      const aiMsg: Message = { role: "ai", text: "", streaming: true };
      setMessages((prev) => [...prev, userMsg, aiMsg]);
      setIsStreaming(true);

      bufferRef.current = "";
      doneRef.current = false;
      stopTypewriter();

      const history: SphereAIMessage[] = messages
        .filter((m) => m.role !== "error")
        .map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.text,
        }));

      const stop = streamSphereAIChat(trimmed, history, {
        onToken: (token) => {
          bufferRef.current += token;
        },
        onStatus: (nextStatus) => setStatus(nextStatus),
        onReplace: (text) => {
          // The backend validated the streamed text and changed it; drop
          // anything the typewriter has not revealed yet and show the final.
          bufferRef.current = "";
          setMessages((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i].role === "ai" && next[i].streaming) {
                next[i] = { ...next[i], text };
                break;
              }
            }
            return next;
          });
        },
        onDone: () => {
          doneRef.current = true;
        },
        onSources: (sources) => {
          setMessages((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i].role === "ai" && next[i].streaming) {
                next[i] = { ...next[i], sources };
                break;
              }
            }
            return next;
          });
        },
        onError: (error) => {
          setHasError(true);
          stopTypewriter();
          const rest = bufferRef.current;
          bufferRef.current = "";
          if (rest) appendToStreamingMsg(rest);
          setMessages((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i].role === "ai" && next[i].streaming) {
                if (next[i].text.length === 0) {
                  next.splice(i, 1);
                } else {
                  next[i] = { ...next[i], streaming: false };
                }
                break;
              }
            }
            next.push({
              role: "error",
              text: error,
              retryQuestion: trimmed,
            });
            return next;
          });
          setIsStreaming(false);
          abortRef.current = null;
        },
      });
      abortRef.current = stop;

      // ponytail: fixed reveal rate with catch-up; tune 150 if pacing feels off
      typerRef.current = setInterval(() => {
        const buffered = bufferRef.current;
        if (!buffered) {
          if (doneRef.current) flushAndFinalize();
          return;
        }
        const step = Math.max(2, Math.ceil(buffered.length / 150));
        appendToStreamingMsg(buffered.slice(0, step));
        bufferRef.current = buffered.slice(step);
      }, 16);
    },
    [messages, isStreaming, appendToStreamingMsg, flushAndFinalize],
  );

  // questionBefore is the student question the answer at index replies to.
  const questionBefore = (index: number): string => {
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === "user") return messages[i].text;
    }
    return "";
  };

  // rateAnswer records a thumbs rating on one finished answer. The message is
  // marked before the request so the buttons disappear on the first click and
  // the same answer cannot be submitted twice; a failed request clears the mark
  // so the student can try again.
  const rateAnswer = async (index: number, rating: "up" | "down") => {
    const answer = messages[index];
    if (
      !answer ||
      answer.role !== "ai" ||
      answer.streaming ||
      !answer.text ||
      answer.feedback
    ) {
      return;
    }
    const question = questionBefore(index);
    setMessages((prev) =>
      prev.map((m, i) => (i === index ? { ...m, feedback: rating } : m)),
    );
    try {
      await sendSphereAIFeedback(question, cleanAnswer(answer.text) || answer.text, rating);
    } catch {
      setMessages((prev) =>
        prev.map((m, i) =>
          i === index ? { ...m, feedback: undefined } : m,
        ),
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = input;
    setInput("");
    sendMessage(value);
  };

  const handleStop = () => {
    abortRef.current?.();
    abortRef.current = null;
    stopTypewriter();
    const rest = bufferRef.current;
    bufferRef.current = "";
    setMessages((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === "ai" && next[i].streaming) {
          const text = next[i].text + rest;
          if (text.length === 0) {
            next.splice(i, 1);
          } else {
            next[i] = { ...next[i], text, streaming: false, stopped: true };
          }
          break;
        }
      }
      return next;
    });
    setIsStreaming(false);
  };

  const newChat = () => {
    abortRef.current?.();
    abortRef.current = null;
    stopTypewriter();
    bufferRef.current = "";
    setMessages([]);
    setIsStreaming(false);
    setChatStarted(false);
    setHasError(false);
    setStatus("");
    setInput("");
    setFindCollegesOpen(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleQuickCard = (card: (typeof quickCards)[number]) => {
    if (card.label === "Find Colleges") {
      setFindCollegesOpen(true);
      return;
    }
    sendMessage(card.prompt);
  };

  const sendFindColleges = (answers: Record<GuidedFlowStep["key"], string>) => {
    setFindCollegesOpen(false);
    sendMessage(
      `Find colleges in ${answers.district} for ${answers.course} at ${answers.level} level.`,
    );
  };

  const handleClose = () => router.back();

  const headerStatus: "online" | "thinking" | "offline" = isStreaming
    ? "thinking"
    : hasError
      ? "offline"
      : "online";

  return (
    <>
      <div className="flex h-screen w-full flex-col bg-slate-50">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white">
              <img
                src="/icon.png"
                alt="StudSphere"
                className="h-8 w-8 object-contain"
              />
            </div>
            <div>
              <p className="font-semibold leading-tight text-slate-900">
                Sphere AI by Studsphere
              </p>
              <div className="flex items-center gap-2">
                <span
                  className={`block h-1.5 w-1.5 rounded-full ${
                    headerStatus === "thinking"
                      ? "bg-amber-500 animate-pulse"
                      : headerStatus === "offline"
                        ? "bg-red-500"
                        : "bg-green-500"
                  }`}
                ></span>
                <span className="text-[11px] text-slate-500">
                  {headerStatus === "thinking"
                    ? "Thinking…"
                    : headerStatus === "offline"
                      ? "Sphere AI by Studsphere · Offline"
                      : "Sphere AI by Studsphere · Online"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={newChat}
              type="button"
              aria-label="New chat"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <i className="fa-solid fa-plus text-lg"></i>
            </button>
            <button
              onClick={handleClose}
              type="button"
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <i className="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scroll bg-slate-50/50"
        >
          {!chatStarted ? (
            <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center px-4 pt-[8vh] pb-8">
              <div className="mb-10 flex flex-col items-center">
                <div className="mb-2 flex items-center">
                  <h2 className="text-[22px] font-medium text-slate-700 md:text-[26px]">
                    Hi there 👋
                  </h2>
                </div>
                <h1 className="text-center text-[36px] font-medium tracking-tight text-slate-900 md:text-[44px]">
                  Where should we start?
                </h1>
                <p className="mt-3 text-center text-[14px] text-slate-500 max-w-md">
                  Ask anything about colleges, courses, exams, or scholarships
                  in Nepal. Powered by Sphere AI.
                </p>
              </div>
              {findCollegesOpen ? (
                <GuidedFlow
                  steps={findCollegesSteps}
                  onComplete={sendFindColleges}
                  onSkip={() => setFindCollegesOpen(false)}
                />
              ) : (
                <div className="flex w-full flex-wrap justify-center gap-4">
                  {quickCards.map((card) => (
                    <div
                      key={card.label}
                      onClick={() => handleQuickCard(card)}
                      className="flex h-[120px] w-[160px] cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 group md:h-[130px] md:w-[170px]"
                    >
                      <i
                        className={`fa-solid ${card.icon} ${card.color} text-[22px] transition-transform group-hover:scale-110 origin-left`}
                      ></i>
                      <div>
                        <div className="mb-1 text-[13px] font-semibold text-slate-800">
                          {card.label}
                        </div>
                        <div className="text-[11px] leading-[1.4] text-slate-400">
                          {card.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pt-6 pb-8">
              {messages.map((msg, i) =>
                msg.role === "user" ? (
                  <div key={i} className="flex w-full justify-end fade-in-up">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-blue px-5 py-3.5 text-[15px] leading-relaxed text-white shadow-sm sm:max-w-[75%] whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  </div>
                ) : msg.role === "error" ? (
                  <div
                    key={i}
                    className="mx-auto w-full max-w-2xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 fade-in-up"
                  >
                    <div className="font-semibold">Sphere AI is unavailable</div>
                    <div className="mt-0.5">{msg.text}</div>
                    <button
                      type="button"
                      onClick={() => sendMessage(msg.retryQuestion ?? "")}
                      className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <div
                    key={i}
                    className="flex w-full items-start gap-4 fade-in-up"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm">
                      <img
                        src="/icon.png"
                        alt="StudSphere"
                        className="h-6 w-6 object-contain"
                      />
                    </div>
                    <div className="max-w-[90%] sm:max-w-[80%]">
                      <div
                        className={`prose prose-sm prose-slate max-w-none rounded-2xl rounded-bl-md border border-slate-200 bg-white px-5 py-4 text-[15px] leading-7 text-slate-800 shadow-sm min-h-[3rem] prose-p:my-2 prose-p:leading-7 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-strong:text-slate-900 prose-a:text-brand-blue prose-a:no-underline hover:prose-a:underline first:prose-p:mt-0 last:prose-p:mb-0 ${!msg.text && msg.streaming ? "flex items-center" : ""}`}
                      >
                        {msg.text ? (
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {cleanAnswer(msg.text) || msg.text}
                          </ReactMarkdown>
                        ) : msg.streaming ? (
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                                style={{ animationDelay: "0ms" }}
                              ></span>
                              <span
                                className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                                style={{ animationDelay: "150ms" }}
                              ></span>
                              <span
                                className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                                style={{ animationDelay: "300ms" }}
                              ></span>
                            </div>
                            {status && (
                              <span className="text-[12px] text-slate-400">
                                {status}
                              </span>
                            )}
                          </div>
                        ) : (
                          " "
                        )}
                      </div>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {msg.sources.map((source) => (
                            <Link
                              key={`${source.type}:${source.label}`}
                              href={source.url}
                              title={source.label}
                              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-700 transition hover:border-brand-blue hover:bg-white hover:text-brand-blue"
                            >
                              <i className="fa-solid fa-arrow-up-right-from-square text-[10px] text-slate-400"></i>
                              <span className="truncate">{chipLabel(source.label)}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                      {msg.stopped && (
                        <div className="mt-1 text-[11px] italic text-slate-400">
                          Stopped
                        </div>
                      )}
                      {!msg.streaming && msg.text.length > 0 && (
                        <div className="mt-2 flex items-center gap-1">
                          {msg.feedback ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                              <i
                                className={`fa-solid fa-thumbs-${msg.feedback} text-slate-500`}
                              ></i>
                              Thanks for the feedback
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                aria-label="Good answer"
                                onClick={() => rateAnswer(i, "up")}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <i className="fa-regular fa-thumbs-up text-[12px]"></i>
                              </button>
                              <button
                                type="button"
                                aria-label="Bad answer"
                                onClick={() => rateAnswer(i, "down")}
                                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              >
                                <i className="fa-regular fa-thumbs-down text-[12px]"></i>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t border-slate-200 bg-white p-3">
          <div className="mx-auto flex w-full max-w-[700px] flex-col gap-3">
            <form
              onSubmit={handleSubmit}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isStreaming}
                className="w-full rounded-xl border border-transparent bg-slate-100 px-5 py-3.5 pr-14 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-500 focus:border-brand-blue focus:bg-white focus:ring-2 focus:ring-brand-blue/20 disabled:opacity-60"
                placeholder="Ask about colleges, courses, or scholarships..."
                autoComplete="off"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  aria-label="Stop"
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-slate-700 text-white shadow-lg transition-colors hover:bg-slate-800"
                >
                  <i className="fa-solid fa-stop text-sm"></i>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send"
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-brand-blue text-white shadow-lg transition-colors hover:bg-brand-hover disabled:opacity-40 disabled:hover:bg-brand-blue"
                >
                  <i className="fa-solid fa-arrow-up text-sm"></i>
                </button>
              )}
            </form>
            <div className="text-center text-[11px] text-slate-400">
              Sphere AI can make mistakes. Verify important details.
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .fade-in-up { animation: fadeInUp 0.4s ease-out forwards; opacity: 0; transform: translateY(10px); }
        @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background-color: #e2e8f0; border-radius: 10px; }
      `}</style>
    </>
  );
};

export default SphereAIPage;
