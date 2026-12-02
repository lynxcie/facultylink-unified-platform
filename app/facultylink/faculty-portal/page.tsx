"use client";

import React, { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import FacultyPortalShell from "@/components/facultylink/faculty/FacultyPortalShell";
import type { AcademicSupportRequest } from "@/lib/studentPortalData";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function FacultyDashboardPage() {
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const currentUserId = currentUser?.id;
  const [dbRequests, setDbRequests] = useState<DbConsultationRequest[]>([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const fetchFacultyDashboard = useCallback(async () => {
    if (!currentUserId) return;
    const q = encodeURIComponent(currentUserId);
    try {
      const [reqRes, msgRes] = await Promise.all([
        fetch(`/api/consultations/requests?facultyId=${q}`, { cache: "no-store" }),
        fetch(`/api/consultations/messages?facultyId=${q}`, { cache: "no-store" }),
      ]);
      if (reqRes.ok) {
        const data = await reqRes.json();
        if (data.success && Array.isArray(data.requests)) {
          setDbRequests(data.requests as DbConsultationRequest[]);
        }
      }
      if (msgRes.ok) {
        const mData = await msgRes.json();
        if (mData.success && typeof mData.totalUnread === "number") {
          setUnreadMessagesCount(mData.totalUnread);
        }
      }
    } catch {
      // ignore transient errors
    }
  }, [currentUserId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchFacultyDashboard();
    }, 0);
    const onFocus = () => {
      void fetchFacultyDashboard();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void fetchFacultyDashboard();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [fetchFacultyDashboard]);

  const requests: AcademicSupportRequest[] = dbRequests.map((r) => ({
    id: r.id,
    topic: `${r.topic} (${r.studentName})`,
    description: r.description,
    facultyId: r.facultyId,
    facultyName: r.facultyName,
    department: r.department,
    status: r.status,
    date: r.dateDisplay,
    time: r.timeDisplay,
    updated: new Date(r.updatedAt).toLocaleString(),
    location: r.location,
    facultyInitials: r.facultyName.slice(0, 2).toUpperCase(),
  }));

  const facultyDisplayName = currentUser?.name || "Faculty Member";

  const pendingRequests = requests.filter(
    (r) => r.status === "Pending" || r.status === "Alternative Time Proposed"
  );
  const upcomingConsultations = requests.filter((r) => r.status === "Approved");
  const completedConsultations = requests.filter((r) => r.status === "Completed");

  return (
    <FacultyPortalShell activeKey="dashboard" crumbTitle="Dashboard">
      <div className="space-y-8">
        {/* Top Hero Banner matching Figma Screenshot 9 */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
              FACULTY DASHBOARD
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Good day, {facultyDisplayName}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Review student needs, upcoming consultations, and learning activity.
            </p>
          </div>

          <div>
            <Link
              href="/facultylink/faculty-portal/consultations"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#52642D] text-white text-xs sm:text-sm font-semibold hover:bg-[#556830] shadow-sm transition"
            >
              <span>Review Requests</span>
            </Link>
          </div>
        </div>

        {/* 4 Summary Stat Cards matching Figma Screenshot 9 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Pending */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {pendingRequests.length}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Pending requests
              </div>
            </div>
          </div>

          {/* Card 2: Upcoming */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {upcomingConsultations.length}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Upcoming consultations
              </div>
            </div>
          </div>

          {/* Card 3: Messages */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {unreadMessagesCount}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Unread messages
              </div>
            </div>
          </div>

          {/* Card 4: Completed */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {completedConsultations.length}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Completed consultations
              </div>
            </div>
          </div>
        </div>

        {/* Middle Section: Incoming requests & Recent activity matching Figma Screenshot 9 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Incoming requests (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-gray-900">
                  Incoming requests
                </h3>
                <Link
                  href="/facultylink/faculty-portal/consultations"
                  className="text-xs font-semibold text-[#556830] hover:underline"
                >
                  View all
                </Link>
              </div>

              {pendingRequests.length === 0 ? (
                /* Empty state matching Figma Screenshot 9 */
                <div className="border border-dashed border-gray-200 rounded-2xl p-10 text-center flex flex-col items-center justify-center my-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-3">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <h4 className="text-sm font-bold text-gray-800 mb-1">
                    No pending requests
                  </h4>
                  <p className="text-xs text-gray-400">
                    New student requests will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl border border-gray-100 bg-gray-50/60 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#556830]">{req.id}</span>
                          <span className="text-xs font-bold text-gray-900">{req.topic}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{req.date} · {req.time}</p>
                      </div>
                      <Link
                        href="/facultylink/faculty-portal/consultations"
                        className="px-3 py-1.5 bg-[#52642D] text-white rounded-lg text-xs font-semibold hover:bg-[#556830]"
                      >
                        Review
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
              <span>Automatic sync with student portal</span>
              <Link
                href="/facultylink/faculty-portal/consultations"
                className="text-[#556830] font-semibold hover:underline"
              >
                Open Consultation Manager →
              </Link>
            </div>
          </div>

          {/* Right: Recent activity (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-4">
                Recent activity
              </h3>
              {requests.length === 0 ? (
                <p className="text-xs text-gray-400 py-6">
                  No recent activity.
                </p>
              ) : (
                <ul className="space-y-3">
                  {requests.slice(0, 5).map((req) => (
                    <li
                      key={req.id}
                      className="flex items-start justify-between gap-3 text-xs border-b border-gray-100 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-900 truncate">
                          {req.id} · {req.topic}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          {req.date} · {req.time}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 border ${
                          req.status === "Approved" || req.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : req.status === "Declined" || req.status === "Cancelled"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {req.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
              <span>Live consultation timeline</span>
              <Link
                href="/facultylink/faculty-portal/consultations"
                className="text-[#556830] font-semibold hover:underline"
              >
                View all →
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Section: Quick actions matching Figma Screenshot 9 */}
        <div>
          <h3 className="text-base font-bold text-gray-900 mb-4">
            Quick actions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Quick Action 1 */}
            <Link
              href="/facultylink/faculty-portal/consultations"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#52642D] group-hover:text-white transition">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 group-hover:text-emerald-900 transition">
                    Review Requests
                  </div>
                  <div className="text-xs text-gray-500">
                    Manage incoming support needs
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>

            {/* Quick Action 2 */}
            <Link
              href="/facultylink/faculty-portal/consultations?tab=availability"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#52642D] group-hover:text-white transition">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 group-hover:text-emerald-900 transition">
                    Manage Availability
                  </div>
                  <div className="text-xs text-gray-500">
                    Add or review consultation times
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>

            {/* Quick Action 3 */}
            <Link
              href="/facultylink/faculty-portal/messages"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#52642D] group-hover:text-white transition">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 group-hover:text-emerald-900 transition">
                    Open Messages
                  </div>
                  <div className="text-xs text-gray-500">
                    Reply to student conversations
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </FacultyPortalShell>
  );
}
