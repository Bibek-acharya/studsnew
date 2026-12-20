"use client";

import React, { useEffect, useState, useRef } from "react";
import { Info } from "lucide-react";
import { messageApi, Message, Conversation } from "@/services/message.api";
import { collegeApi } from "@/services/college.api";
import { dashboardApi } from "@/services/dashboard.api";
import { getImageUrl } from "@/services/api";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";
import { dayLabel, sameDay } from "./messagingFormat";

interface ChatWindowProps {
  conversation: Conversation;
  userRole: "student" | "institution";
  userId: number;
  onToggleContactInfo?: () => void;
  showContactInfo?: boolean;
  /** Mobile: return to the conversation list. */
  onBack?: () => void;
}

const STUDENT_QUICK_REPLIES = ["What documents do I need?", "What are the fees?", "Is hostel available?"];

export default function ChatWindow({ conversation, userRole, userId, onToggleContactInfo, showContactInfo, onBack }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<Array<{ user_type: string; user_id: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [otherAvatarUrl, setOtherAvatarUrl] = useState<string>("");
  const [ownAvatarUrl, setOwnAvatarUrl] = useState<string>("");
  const messagesRef = useRef<HTMLDivElement>(null);
  // Set once the first batch of messages is on screen and scrolled to the latest.
  const openedRef = useRef(false);

  useEffect(() => {
    const tokenKey = userRole === "student" ? "token" : "institutionToken";
    const userKey = userRole === "student" ? "studsphere_user" : "institutionUser";
    const token = localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey);
    const userData = localStorage.getItem(userKey) || sessionStorage.getItem(userKey);
    if (userData) {
      try {
        const parsed = JSON.parse(userData);
        const imgUrl = parsed.image_url || parsed.logo_url || "";
        if (imgUrl) setOwnAvatarUrl(getImageUrl(imgUrl.startsWith("/") ? imgUrl : `/${imgUrl}`));
      } catch {}
    }

    async function fetchOtherAvatar() {
      try {
        if (userRole === "student" && conversation.institution_id) {
          const resp = await collegeApi.getPublicInstitutionById(conversation.institution_id);
          const data = resp?.data || resp;
          if (data?.logo_url) setOtherAvatarUrl(getImageUrl(data.logo_url.startsWith("/") ? data.logo_url : `/${data.logo_url}`));
        } else if (userRole === "institution" && conversation.student_id) {
          if (token) {
            const resp = await dashboardApi.getStudentProfile(conversation.student_id);
            const data = resp?.data || resp;
            if (data?.image_url) setOtherAvatarUrl(getImageUrl(data.image_url.startsWith("/") ? data.image_url : `/${data.image_url}`));
          }
        }
      } catch {}
    }
    fetchOtherAvatar();
  }, [userRole, conversation.institution_id, conversation.student_id]);

  useEffect(() => {
    loadMessages();
    const cleanup = setupWebSocketListeners();
    markAsRead();

    const pollInterval = setInterval(async () => {
      try {
        const latestMsgs = await messageApi.getMessages(conversation.id, 1, 0);
        if (!latestMsgs || latestMsgs.length === 0) return;
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const newMsgs = latestMsgs.filter((m) => !existingIds.has(m.id));
          if (newMsgs.length === 0) return prev;
          return [...prev, ...newMsgs].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        });
      } catch {}
    }, 5000);

    return () => {
      cleanup();
      clearInterval(pollInterval);
    };
  }, [conversation.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      const data = await messageApi.getMessages(conversation.id, 50, 0);
      setMessages(data);
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListeners = () => {
    const unsubCreated = messageApi.on("message.created", (data) => {
      if (data.conversation_id === conversation.id) {
        const incoming = data.message;
        setMessages((prev) => {
          const exists = prev.some((m) => m.client_message_id === incoming.client_message_id);
          if (exists) {
            return prev.map((m) =>
              m.client_message_id === incoming.client_message_id ? { ...incoming, status: "sent" } : m
            );
          }
          return [...prev, { ...incoming, status: "delivered" }];
        });
      }
    });

    const unsubRead = messageApi.on("message.read", (data) => {
      if (data.conversation_id === conversation.id) {
        setMessages((prev) =>
          prev.map((m) => (m.sender_id === userId ? { ...m, status: "read" } : m))
        );
      }
    });

    const unsubTypingStart = messageApi.on("typing.start", (data) => {
      if (data.conversation_id === conversation.id) {
        setTypingUsers((prev) => [
          ...prev.filter((u) => !(u.user_type === data.user_type && u.user_id === data.user_id)),
          { user_type: data.user_type, user_id: data.user_id },
        ]);
      }
    });

    const unsubTypingStop = messageApi.on("typing.stop", (data) => {
      if (data.conversation_id === conversation.id) {
        setTypingUsers((prev) =>
          prev.filter((u) => !(u.user_type === data.user_type && u.user_id === data.user_id))
        );
      }
    });

    return () => {
      unsubCreated();
      unsubRead();
      unsubTypingStart();
      unsubTypingStop();
    };
  };

  const markAsRead = async () => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage) {
      await messageApi.markAsRead(conversation.id, lastMessage.id);
      messageApi.sendReadReceipt(conversation.id, lastMessage.id);
    }
  };

  const handleSend = async (content: string, attachmentIds: number[]) => {
    const clientMessageId = crypto.randomUUID();

    const tempMessage: Message = {
      id: Date.now(),
      conversation_id: conversation.id,
      sender_type: userRole,
      sender_id: userId,
      sender_name: "You",
      client_message_id: clientMessageId,
      content,
      created_at: new Date().toISOString(),
      edited_at: null,
      deleted_at: null,
      read_at: null,
      status: "sending",
      attachments: [],
    };

    setMessages((prev) => [...prev, tempMessage]);

    try {
      const sentMessage = await messageApi.sendMessage(conversation.id, {
        content,
        client_message_id: clientMessageId,
        attachment_ids: attachmentIds,
      });

      setMessages((prev) =>
        prev.map((m) => (m.client_message_id === clientMessageId ? { ...sentMessage, status: "sent" } : m))
      );
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) => (m.client_message_id === clientMessageId ? { ...m, status: "sending" } : m))
      );
      console.error("Failed to send message:", error);
    }
  };

  const handleUpload = async (file: File): Promise<number> => {
    const response = await messageApi.uploadFile(file);
    return response.upload_id;
  };

  const scrollToBottom = () => {
    // Scroll the message pane itself; scrollIntoView would also scroll the dashboard page.
    const el = messagesRef.current;
    if (!el || messages.length === 0) return;
    if (!openedRef.current) {
      // First paint of a conversation: land on the latest message, no animation.
      openedRef.current = true;
      el.scrollTop = el.scrollHeight;
      return;
    }
    // Later messages glide down, unless the reader scrolled up to read history.
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 240;
    const last = messages[messages.length - 1];
    if (nearBottom || (last.sender_type === userRole && last.sender_id === userId)) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  };

  const handleEdit = async (message: Message, newContent: string) => {
    await messageApi.editMessage(conversation.id, message.id, newContent);
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? { ...m, content: newContent, edited_at: new Date().toISOString() } : m))
    );
  };

  const handleDelete = async (message: Message) => {
    await messageApi.deleteMessage(conversation.id, message.id);
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? { ...m, deleted_at: new Date().toISOString() } : m))
    );
  };

  const contactName = userRole === "student" ? conversation.institution_name : conversation.student_name;
  const contactInitials = (contactName || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const otherInitials = contactInitials;
  const listAvatar = userRole === "student" ? conversation.institution_logo : conversation.student_image;
  const headerAvatarUrl = otherAvatarUrl || (listAvatar ? getImageUrl(listAvatar) : "");

  return (
    <main className="relative flex min-w-0 flex-1 flex-col bg-white">
      <header className="flex flex-shrink-0 items-center gap-3 border-b border-[#E4E7F2] bg-white px-4 py-3.5 sm:px-[18px]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="flex h-10 w-10 items-center justify-center rounded-[10px] text-slate-600 hover:bg-slate-100 md:hidden"
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          </button>
        )}
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EEF3FF] text-sm font-bold text-blue-600">
          {headerAvatarUrl ? <img src={headerAvatarUrl} alt="" className="h-full w-full object-cover" /> : contactInitials}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold text-slate-900">{contactName || "Unknown"}</h2>
          <p className="text-[13px] text-slate-500">{userRole === "student" ? "College" : "Student"}</p>
        </div>
        {onToggleContactInfo && (
          <button
            type="button"
            onClick={onToggleContactInfo}
            aria-pressed={!!showContactInfo}
            aria-label="Conversation details"
            title="Details"
            className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors ${
              showContactInfo ? "bg-[#F3F4FF] text-brand-blue" : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            <Info className="h-5 w-5" />
          </button>
        )}
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto bg-[#F8F9FC] px-4 py-5 sm:px-6" id="chatMessagesContainer" aria-live="polite" ref={messagesRef}>
        {loading ? (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 text-sm">
            <i className="fa-regular fa-comments text-3xl mb-2 text-slate-200"></i>
            No messages yet
          </div>
        ) : (
          <>
            {messages.map((message, i) => {
              const sent = new Date(message.created_at);
              const newDay = i === 0 || !sameDay(sent, new Date(messages[i - 1].created_at));
              return (
                <React.Fragment key={message.id}>
                  {newDay && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-[#E9EBF3] px-3 py-1 text-xs font-semibold text-slate-600">{dayLabel(sent)}</span>
                    </div>
                  )}
                  <MessageBubble
                    message={message}
                    isOwn={message.sender_type === userRole && message.sender_id === userId}
                    otherInitials={otherInitials}
                    otherAvatarUrl={headerAvatarUrl}
                    ownAvatarUrl={ownAvatarUrl}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                </React.Fragment>
              );
            })}
          </>
        )}
      </div>

      <TypingIndicator typingUsers={typingUsers} currentUserId={userId} />

      <MessageInput
        onSend={handleSend}
        onTypingStart={() => messageApi.sendTypingStart(conversation.id)}
        onTypingStop={() => messageApi.sendTypingStop(conversation.id)}
        onUpload={handleUpload}
        suggestions={userRole === "student" ? STUDENT_QUICK_REPLIES : undefined}
      />
    </main>
  );
}
