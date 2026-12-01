"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import type { DemoUser } from "@/lib/authDemo";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";
import type { PublicDbUser } from "@/app/api/users/route";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  href: string;
  tone: "emerald" | "amber" | "blue" | "red";
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return "Just now";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface NotificationBellProps {
  user: DemoUser;
}

export default function NotificationBell({ user }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);
  const [modalFilter, setModalFilter] = useState<"all" | "unread">("all");
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load persisted read notification IDs from MySQL
  useEffect(() => {
    if (!user.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/notifications/reads?userId=${encodeURIComponent(user.id)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.keys)) {
          setReadIds(data.keys as string[]);
        }
      } catch {
        // ignore transient network errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const persistReadIds = (next: string[]) => {
    const newKeys = next.filter((id) => !readIds.includes(id));
    setReadIds(next);
    if (!user.id || newKeys.length === 0) return;
    void fetch("/api/notifications/reads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, keys: newKeys }),
    }).catch(() => {
      // ignore transient network errors
    });
  };

  const fetchNotifications = useCallback(async () => {
    const items: AppNotification[] = [];

    try {
      if (user.role === "student") {
        const res = await fetch(
          `/api/consultations/requests?studentId=${encodeURIComponent(user.id)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.requests)) {
            (data.requests as DbConsultationRequest[]).forEach((req) => {
              const tone =
                req.status === "Approved" || req.status === "Completed"
                  ? "emerald"
                  : req.status === "Declined" || req.status === "Cancelled"
                  ? "red"
                  : "amber";
              items.push({
                id: `req-${req.id}-${req.status}`,
                title:
                  req.status === "Approved"
                    ? `Consultation Confirmed (${req.id})`
                    : req.status === "Declined"
                    ? `Consultation Declined (${req.id})`
                    : req.status === "Completed"
                    ? `Consultation Completed (${req.id})`
                    : `Consultation Request ${req.status} (${req.id})`,
                message: `${req.topic} with ${req.facultyName} on ${req.dateDisplay} (${req.timeDisplay}).`,
                time: formatRelativeTime(req.updatedAt),
                href: "/facultylink/student/requests",
                tone,
              });
            });
          }
        }
        items.push({
          id: `welcome-student-${user.id}`,
          title: "Welcome to FacultyLink Student Portal",
          message: "Browse approved faculty profiles in Find Faculty to book a consultation.",
          time: "Account active",
          href: "/facultylink/student/find-faculty",
          tone: "blue",
        });
      } else if (user.role === "faculty") {
        const [reqRes, usersRes] = await Promise.all([
          fetch(`/api/consultations/requests?facultyId=${encodeURIComponent(user.id)}`, {
            cache: "no-store",
          }),
          fetch("/api/users", { cache: "no-store" }),
        ]);

        if (reqRes.ok) {
          const data = await reqRes.json();
          if (data.success && Array.isArray(data.requests)) {
            (data.requests as DbConsultationRequest[]).forEach((req) => {
              items.push({
                id: `fac-req-${req.id}-${req.status}`,
                title:
                  req.status === "Pending"
                    ? `New Student Request from ${req.studentName}`
                    : `Appointment ${req.status} (${req.id})`,
                message: `${req.topic} · ${req.dateDisplay} (${req.timeDisplay})`,
                time: formatRelativeTime(req.updatedAt),
                href: "/facultylink/faculty-portal/consultations",
                tone: req.status === "Pending" ? "amber" : req.status === "Approved" ? "emerald" : "blue",
              });
            });
          }
        }

        if (usersRes.ok) {
          const uData = await usersRes.json();
          if (uData.success && Array.isArray(uData.users)) {
            const me = (uData.users as PublicDbUser[]).find((u) => u.id === user.id);
            if (me) {
              items.push({
                id: `fac-approval-${me.id}-${me.isApproved ? "approved" : "pending"}`,
                title: me.isApproved
                  ? "Faculty Profile Approved by Admin"
                  : "Faculty Profile Pending Admin Approval",
                message: me.isApproved
                  ? "Your profile is now visible to students in Find Faculty. Add available consultation slots to accept bookings."
                  : "Your faculty account is waiting for Administrator review before appearing in Find Faculty.",
                time: me.isApproved ? "Approved" : "Pending review",
                href: "/facultylink/faculty-portal/profile",
                tone: me.isApproved ? "emerald" : "amber",
              });
            }
          }
        }
      } else if (user.role === "admin") {
        const [usersRes, reqRes] = await Promise.all([
          fetch("/api/users", { cache: "no-store" }),
          fetch("/api/consultations/requests", { cache: "no-store" }),
        ]);

        if (usersRes.ok) {
          const uData = await usersRes.json();
          if (uData.success && Array.isArray(uData.users)) {
            const users = uData.users as PublicDbUser[];
            users
              .filter((u) => u.role === "faculty" && !u.isApproved)
              .forEach((fac) => {
                items.push({
                  id: `admin-fac-pending-${fac.id}`,
                  title: `Faculty Approval Needed: ${fac.name}`,
                  message: `${fac.department} (${fac.email}) registered and is awaiting review in Faculty Directory.`,
                  time: formatRelativeTime(fac.createdAt),
                  href: "/facultylink/admin/faculty-directory",
                  tone: "amber",
                });
              });

            users
              .filter((u) => u.role !== "admin")
              .slice(0, 5)
              .forEach((u) => {
                items.push({
                  id: `admin-user-reg-${u.id}`,
                  title: `New ${u.role === "faculty" ? "Faculty" : "Student"} Registered`,
                  message: `${u.name} (${u.idNumber}) joined ${u.department}.`,
                  time: formatRelativeTime(u.createdAt),
                  href: "/facultylink/admin/users",
                  tone: "blue",
                });
              });
          }
        }

        if (reqRes.ok) {
          const rData = await reqRes.json();
          if (rData.success && Array.isArray(rData.requests)) {
            (rData.requests as DbConsultationRequest[]).slice(0, 4).forEach((req) => {
              items.push({
                id: `admin-req-${req.id}-${req.status}`,
                title: `Consultation ${req.status}: ${req.id}`,
                message: `${req.studentName} → ${req.facultyName} (${req.topic})`,
                time: formatRelativeTime(req.updatedAt),
                href: "/facultylink/admin/reports",
                tone: req.status === "Approved" ? "emerald" : "blue",
              });
            });
          }
        }
      }
    } catch {
      // ignore transient errors
    }

    setNotifications(items);
  }, [user.id, user.role]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchNotifications();
    }, 0);
    const onFocus = () => {
      void fetchNotifications();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void fetchNotifications();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [fetchNotifications]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const readSet = new Set(readIds);
  const unreadCount = notifications.filter((n) => !readSet.has(n.id)).length;

  const markOneRead = (id: string) => {
    if (!readSet.has(id)) {
      persistReadIds([...readIds, id]);
    }
  };

  const markAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistReadIds(allIds);
  };

  const dotColor = (tone: AppNotification["tone"]) => {
    if (tone === "emerald") return "bg-emerald-500";
    if (tone === "amber") return "bg-amber-500";
    if (tone === "red") return "bg-red-500";
    return "bg-blue-500";
  };

  const modalList =
    modalFilter === "unread"
      ? notifications.filter((n) => !readSet.has(n.id))
      : notifications;

  return (
    <>
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            void fetchNotifications();
          }}
          className="w-9 h-9 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition relative cursor-pointer"
          aria-label="Notifications"
          title={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.8}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown Panel */}
        {open && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-gray-900">Notifications</h4>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-[#14532D]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[11px] font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Notification Items */}
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-400">
                  No notifications yet.
                </div>
              ) : (
                notifications.slice(0, 5).map((notif) => {
                  const isUnread = !readSet.has(notif.id);
                  return (
                    <Link
                      key={notif.id}
                      href={notif.href}
                      onClick={() => {
                        markOneRead(notif.id);
                        setOpen(false);
                      }}
                      className={`block px-4 py-3 hover:bg-gray-50 transition ${
                        isUnread ? "bg-emerald-50/40" : "bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                            isUnread ? dotColor(notif.tone) : "bg-gray-200"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-gray-900 truncate">
                              {notif.title}
                            </p>
                            <span className="text-[10px] text-gray-400 whitespace-nowrap">
                              {notif.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-600 mt-0.5 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setModalFilter("all");
                  setShowAllModal(true);
                }}
                className="text-xs font-bold text-[#14532D] hover:underline mx-auto cursor-pointer"
              >
                See All Notifications ({notifications.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full "See All Notifications" Modal */}
      {showAllModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setShowAllModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[82vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">All Notifications</h3>
                <p className="text-[11px] text-gray-500">
                  Real-time updates and actions across your FacultyLink workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close notifications"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Filter & Mark All Read Bar */}
            <div className="px-6 py-2.5 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModalFilter("all")}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    modalFilter === "all"
                      ? "bg-[#0d381e] text-white"
                      : "text-gray-600 hover:bg-gray-200/70"
                  }`}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalFilter("unread")}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    modalFilter === "unread"
                      ? "bg-[#0d381e] text-white"
                      : "text-gray-600 hover:bg-gray-200/70"
                  }`}
                >
                  Unread ({unreadCount})
                </button>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Full List */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {modalList.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400">
                  {modalFilter === "unread"
                    ? "You're all caught up! No unread notifications."
                    : "No notifications yet."}
                </div>
              ) : (
                modalList.map((notif) => {
                  const isUnread = !readSet.has(notif.id);
                  return (
                    <Link
                      key={notif.id}
                      href={notif.href}
                      onClick={() => {
                        markOneRead(notif.id);
                        setShowAllModal(false);
                      }}
                      className={`block px-6 py-3.5 hover:bg-gray-50 transition ${
                        isUnread ? "bg-emerald-50/40" : "bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${
                            isUnread ? dotColor(notif.tone) : "bg-gray-200"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-gray-900">{notif.title}</p>
                            <span className="text-[11px] text-gray-400 whitespace-nowrap">
                              {notif.time}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                            {notif.message}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>

            <div className="px-6 py-3 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
