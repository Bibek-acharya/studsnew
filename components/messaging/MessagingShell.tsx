"use client";

import React, { useState, useEffect } from "react";
import { messageApi, Conversation } from "@/services/message.api";
import { MessagingProvider, useMessaging } from "./MessagingContext";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";
import ContactInfo from "./ContactInfo";

function getStoredUserId(userRole: "student" | "institution"): number {
  const storageKeys = userRole === "student" ? ["studsphere_user", "user"] : ["institutionUser"];
  if (typeof window === "undefined") return 0;
  for (const key of storageKeys) {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      const userData = storage.getItem(key);
      if (userData) {
        try {
          const parsed = JSON.parse(userData);
          const id = parsed.id || parsed.user?.id;
          if (id) return id;
        } catch {}
      }
    }
  }
  return 0;
}

function Shell({ userRole }: { userRole: "student" | "institution" }) {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [userId, setUserId] = useState<number>(() => getStoredUserId(userRole));
  const [showContactInfo, setShowContactInfo] = useState(false);
  const { conversations, markConversationRead } = useMessaging();

  useEffect(() => {
    const rawUserId = getStoredUserId(userRole);
    const tokenKey = userRole === "student" ? "token" : "institutionToken";
    const token = localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey);
    if (token) {
      messageApi.connectWebSocket(userRole, rawUserId, token);
    }
    return () => { messageApi.disconnectWebSocket(); };
  }, [userRole]);

  const handleSelect = (conv: Conversation) => {
    setSelectedConversation(conv);
    markConversationRead(conv.id);
  };

  return (
    <div className="flex-1 flex overflow-hidden h-full max-w-[1920px] mx-auto w-full">
      {/* Below md the list and the chat take turns instead of sharing the screen. */}
      <div className={`${selectedConversation ? "hidden md:flex" : "flex"} w-full md:w-auto`}>
        <ConversationList userRole={userRole} selectedId={selectedConversation?.id || null}
          onSelect={handleSelect} conversations={conversations} />
      </div>
      {selectedConversation ? (
        <>
          <ChatWindow key={selectedConversation.id} conversation={selectedConversation} userRole={userRole}
            userId={userId} onToggleContactInfo={() => setShowContactInfo(!showContactInfo)}
            showContactInfo={showContactInfo}
            onBack={() => { setSelectedConversation(null); setShowContactInfo(false); }} />
          {showContactInfo && (
            <ContactInfo conversation={selectedConversation} userRole={userRole}
              onClose={() => setShowContactInfo(false)} />
          )}
        </>
      ) : (
        <main className="hidden md:flex flex-1 bg-white flex-col min-w-0 items-center justify-center gap-3 px-6 text-center">
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0FF] text-[#5B5BF0]">
            <i className="fa-regular fa-comments text-4xl" aria-hidden="true"></i>
          </span>
          <h2 className="mt-2 text-[21px] font-bold text-slate-900">Pick a conversation</h2>
          <p className="max-w-[420px] text-[15px] leading-relaxed text-slate-500">
            Choose a conversation from the list to read it and reply.
          </p>
        </main>
      )}
    </div>
  );
}

export default function MessagingShell({ userRole }: { userRole: "student" | "institution" }) {
  return (
    <MessagingProvider>
      <Shell userRole={userRole} />
    </MessagingProvider>
  );
}
