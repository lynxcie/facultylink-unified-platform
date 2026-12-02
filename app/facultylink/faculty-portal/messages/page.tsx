"use client";

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import FacultyPortalShell from "@/components/facultylink/faculty/FacultyPortalShell";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import { toInitials } from "@/lib/useLiveUsers";
import type { LiveConversation } from "@/app/api/consultations/messages/route";

function FacultyMessagesInner() {
  const searchParams = useSearchParams();
  const reqParam = searchParams.get("req");

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );
  const currentUserId = currentUser?.id;

  const [conversations, setConversations] = useState<LiveConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReqId, setSelectedReqId] = useState<string | null>(reqParam);
  const [inputMessage, setInputMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reqParam) {
      const t = setTimeout(() => setSelectedReqId(reqParam), 0);
      return () => clearTimeout(t);
    }
  }, [reqParam]);

  const fetchConversations = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const res = await fetch(
        `/api/consultations/messages?facultyId=${encodeURIComponent(currentUserId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.conversations)) {
          setConversations(data.conversations as LiveConversation[]);
        }
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchConversations();
    }, 0);
    const onFocus = () => {
      void fetchConversations();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void fetchConversations();
    }, 5000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [fetchConversations]);

  const activeConversation =
    conversations.find((c) => c.requestId === selectedReqId) || null;

  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  const markConversationRead = useCallback(async (requestId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.requestId === requestId ? { ...c, unreadCount: 0 } : c))
    );
    try {
      await fetch("/api/consultations/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, readerRole: "faculty" }),
      });
    } catch {
      // ignore transient errors
    }
  }, []);

  // Mark messages as read in MySQL whenever an active conversation has unread incoming messages
  const activeReqId = activeConversation?.requestId;
  const activeUnread = activeConversation?.unreadCount ?? 0;
  useEffect(() => {
    if (activeReqId && activeUnread > 0) {
      const t = setTimeout(() => {
        void markConversationRead(activeReqId);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [activeReqId, activeUnread, markConversationRead]);

  const handleSelectConversation = (conv: LiveConversation) => {
    setSelectedReqId(conv.requestId);
    if (conv.unreadCount > 0) {
      void markConversationRead(conv.requestId);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !activeConversation || !currentUser || sending) return;

    const text = inputMessage.trim();
    setInputMessage("");
    setSendError(null);
    setSending(true);

    try {
      const res = await fetch("/api/consultations/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: activeConversation.requestId,
          senderId: currentUser.id,
          senderRole: "faculty",
          senderName: currentUser.name,
          text,
        }),
      });
      if (res.ok) {
        await fetchConversations();
      } else {
        const d = await res.json().catch(() => null);
        setSendError(d?.message || "Could not send message. Please try again.");
        setInputMessage(text);
      }
    } catch {
      setSendError("Network error while sending message. Please try again.");
      setInputMessage(text);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length]);

  const facultyName = currentUser?.name || "Faculty Member";

  return (
    <FacultyPortalShell activeKey="messages" crumbTitle="Messages">
      <div className="space-y-6">
        {/* Top Header Block */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            MESSAGES
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Request-linked conversations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Keep every discussion connected to the academic-support request it belongs to.
          </p>
        </div>

        {/* Two-Column Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Conversations List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Conversations
              </h3>
              {totalUnread > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  {totalUnread} unread
                </span>
              )}
            </div>

            <div className="divide-y divide-gray-100">
              {loading ? (
                <div className="p-6 text-center text-xs text-gray-400">
                  Loading conversations...
                </div>
              ) : conversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-500">
                  No active consultation conversations. Completed, declined, and cancelled requests are removed from here automatically.
                </div>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv.requestId === activeConversation?.requestId;
                  const hasUnread = conv.unreadCount > 0;
                  return (
                    <button
                      key={conv.requestId}
                      type="button"
                      onClick={() => handleSelectConversation(conv)}
                      className={`cursor-pointer w-full p-4 flex items-start gap-3 text-left transition ${
                        isActive
                          ? "bg-emerald-50/70 border-l-4 border-l-[#556830]"
                          : hasUnread
                          ? "bg-amber-50/40 hover:bg-amber-50/70"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        <div className="w-10 h-10 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                          {toInitials(conv.studentName)}
                        </div>
                        {hasUnread && (
                          <span
                            title={`${conv.unreadCount} unread message${conv.unreadCount > 1 ? "s" : ""}`}
                            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 ring-2 ring-white"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gray-900 truncate">
                            {conv.studentName}
                          </span>
                          <span className="text-[10px] text-gray-400 flex-shrink-0">
                            {conv.lastTime}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#556830] truncate mt-0.5">
                          {conv.requestId} &bull; {conv.topic}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <p
                            className={`text-[11px] truncate ${
                              hasUnread ? "font-bold text-gray-900" : "text-gray-500"
                            }`}
                          >
                            {conv.lastMessage}
                          </p>
                          {hasUnread && (
                            <span
                              title="Unread message"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#52642D] text-white text-[10px] font-bold flex-shrink-0"
                            >
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                />
                              </svg>
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Active Thread */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 shadow-2xs flex flex-col h-[560px] overflow-hidden">
            {activeConversation ? (
              <>
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      {activeConversation.studentName}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {activeConversation.requestId} &bull; {activeConversation.topic} ({activeConversation.status})
                    </p>
                  </div>
                  <Link
                    href="/facultylink/faculty-portal/consultations"
                    className="px-3.5 py-1.5 rounded-xl border border-emerald-200 text-[#556830] text-xs font-semibold hover:bg-emerald-50 transition"
                  >
                    View Request
                  </Link>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white">
                  {activeConversation.messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-gray-400 space-y-1">
                      <p className="font-semibold text-gray-600">
                        Start chatting with {activeConversation.studentName}
                      </p>
                      <p>
                        Messages here are linked to {activeConversation.requestId} ({activeConversation.topic}).
                      </p>
                    </div>
                  ) : (
                    activeConversation.messages.map((msg) => {
                      const isFaculty = msg.senderRole === "faculty";
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isFaculty ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-2xs ${
                              isFaculty
                                ? "bg-[#52642D] text-white rounded-br-sm"
                                : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm"
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="text-[10px] text-gray-400 mt-1 px-1">
                            {msg.senderName} · {msg.createdAt}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {sendError && (
                  <div className="px-4 py-2 bg-red-50 border-t border-red-200 text-xs text-red-700 font-medium">
                    {sendError}
                  </div>
                )}

                {/* Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-4 border-t border-gray-100 bg-white flex items-center gap-3"
                >
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={`Type your message as ${facultyName}...`}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || sending}
                    className="px-5 py-2.5 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] transition disabled:opacity-50"
                  >
                    {sending ? "Sending..." : "Send"}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-gray-400 p-8 text-center">
                Select a consultation request on the left to open its conversation.
              </div>
            )}
          </div>
        </div>
      </div>
    </FacultyPortalShell>
  );
}

export default function FacultyMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-xs text-gray-500">
          Loading messages...
        </div>
      }
    >
      <FacultyMessagesInner />
    </Suspense>
  );
}
