"use client";

import React, { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import StudentPortalShell from "@/components/facultylink/student/StudentPortalShell";
import type { AcademicSupportRequest } from "@/lib/studentPortalData";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import { toInitials } from "@/lib/useLiveUsers";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function StudentDashboardPage() {
  const storedUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const currentUser = storedUser;
  const userName = currentUser?.name ? currentUser.name.split(" ")[0] : "Student";
  const [selectedRequestModal, setSelectedRequestModal] =
    useState<AcademicSupportRequest | null>(null);

  const currentUserId = currentUser?.id;
  const [dbRequests, setDbRequests] = useState<DbConsultationRequest[]>([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  const fetchStudentDashboard = useCallback(async () => {
    if (!currentUserId) return;
    const q = encodeURIComponent(currentUserId);
    try {
      const [reqRes, msgRes] = await Promise.all([
        fetch(`/api/consultations/requests?studentId=${q}`, { cache: "no-store" }),
        fetch(`/api/consultations/messages?studentId=${q}`, { cache: "no-store" }),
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
      void fetchStudentDashboard();
    }, 0);
    const onFocus = () => {
      void fetchStudentDashboard();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void fetchStudentDashboard();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [fetchStudentDashboard]);

  const requests: AcademicSupportRequest[] = dbRequests.map((r) => ({
    id: r.id,
    topic: r.topic,
    description: r.description,
    facultyId: r.facultyId,
    facultyName: r.facultyName,
    department: r.department,
    status: r.status,
    date: r.dateDisplay,
    time: r.timeDisplay,
    updated: new Date(r.updatedAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    location: r.location,
    facultyInitials: toInitials(r.facultyName),
  }));

  const pendingCount = requests.filter(
    (r) => r.status === "Pending" || r.status === "Alternative Time Proposed"
  ).length;
  const approvedCount = requests.filter((r) => r.status === "Approved").length;
  const completedCount = requests.filter((r) => r.status === "Completed").length;

  // Next consultation is the first upcoming Approved request (or Alternative Time Proposed / Pending if none approved yet)
  const nextConsultation =
    requests.find((r) => r.status === "Approved") ||
    requests.find((r) => r.status === "Alternative Time Proposed") ||
    requests.find((r) => r.status === "Pending") ||
    null;

  return (
    <StudentPortalShell activeKey="dashboard" crumbTitle="Dashboard">
      <div className="space-y-8">
        {/* Top Hero Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase mb-1">
              STUDENT DASHBOARD
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Good day, {userName}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Here&apos;s what needs your attention across your academic support
              activities.
            </p>
          </div>

          <div>
            <Link
              href="/facultylink/student/find-faculty"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0d381e] text-white text-sm font-semibold hover:bg-[#14532D] shadow-sm transition"
            >
              <svg
                className="w-4 h-4 text-emerald-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <span>Find Faculty</span>
            </Link>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Pending */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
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
                {pendingCount}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Pending requests
              </div>
            </div>
          </div>

          {/* Card 2: Approved */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {approvedCount}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Approved requests
              </div>
            </div>
          </div>

          {/* Card 3: Unread */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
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
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {completedCount}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Completed sessions
              </div>
            </div>
          </div>
        </div>

        {/* Middle Section: Next Consultation & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Next Consultation (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase">
                  NEXT CONSULTATION
                </span>
                {nextConsultation && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      nextConsultation.status === "Approved"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {nextConsultation.status}
                  </span>
                )}
              </div>

              {nextConsultation ? (
                <>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">
                    {nextConsultation.topic}
                  </h3>

                  {/* Faculty row */}
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-[#0d381e] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                      {nextConsultation.facultyInitials}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-gray-900">
                        {nextConsultation.facultyName}
                      </div>
                      <div className="text-xs text-gray-500">
                        {nextConsultation.department}
                      </div>
                    </div>
                  </div>

                  {/* Green Info Container */}
                  <div className="bg-[#F0FDF4] border border-emerald-100 rounded-xl p-4 flex flex-wrap gap-6 sm:gap-10 items-center mb-6">
                    <div className="flex items-center gap-3">
                      <div className="text-emerald-700">
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">
                          Date
                        </div>
                        <div className="text-sm font-semibold text-gray-800">
                          {nextConsultation.date}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-emerald-700">
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">
                          Time
                        </div>
                        <div className="text-sm font-semibold text-gray-800">
                          {nextConsultation.time}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-sm text-gray-500">
                  No upcoming consultations scheduled.
                </div>
              )}
            </div>

            {nextConsultation && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/facultylink/student/messages?req=${nextConsultation.id}`}
                  className="px-5 py-2.5 rounded-xl bg-[#0d381e] text-white text-xs sm:text-sm font-semibold hover:bg-[#14532D] shadow-sm transition"
                >
                  Open Conversation
                </Link>
                <button
                  onClick={() => setSelectedRequestModal(nextConsultation)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs sm:text-sm font-semibold hover:bg-gray-50 hover:border-gray-300 transition"
                >
                  View Details
                </button>
              </div>
            )}
          </div>

          {/* Right: Recent activity (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-5">
                Recent activity
              </h3>

              <div className="space-y-4">
                {requests.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6">
                    No recent activity yet. Request academic support from a faculty member to get started.
                  </p>
                ) : (
                  requests.slice(0, 4).map((req) => (
                    <div key={req.id} className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-900">
                          {req.id} ({req.topic}) with {req.facultyName} — {req.status}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {req.updated}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">Activity timeline</span>
              <Link
                href="/facultylink/student/requests"
                className="text-xs font-semibold text-[#14532D] hover:underline"
              >
                View full record
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Section: Quick actions */}
        <div>
          <h3 className="text-base font-bold text-gray-900 mb-4">
            Quick actions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Action 1 */}
            <Link
              href="/facultylink/student/find-faculty"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#0d381e] group-hover:text-white transition">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 group-hover:text-emerald-900 transition">
                    Find Faculty
                  </div>
                  <div className="text-xs text-gray-500">
                    Search by subject and expertise
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>

            {/* Action 2 */}
            <Link
              href="/facultylink/student/requests"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#0d381e] group-hover:text-white transition">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 group-hover:text-emerald-900 transition">
                    View My Requests
                  </div>
                  <div className="text-xs text-gray-500">
                    Track status and appointments
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>

            {/* Action 3 */}
            <Link
              href="/facultylink/student/messages"
              className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs hover:shadow-md hover:border-emerald-200 transition group flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center group-hover:bg-[#0d381e] group-hover:text-white transition">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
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
                    Continue a conversation
                  </div>
                </div>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {selectedRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
                  {selectedRequestModal.id}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {selectedRequestModal.status}
                </span>
              </div>
              <button
                onClick={() => setSelectedRequestModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div>
                <h4 className="text-lg font-bold text-gray-900">
                  {selectedRequestModal.topic}
                </h4>
                <p className="text-sm text-gray-600 mt-1">
                  {selectedRequestModal.description}
                </p>
              </div>

              <div className="bg-[#F8FAFC] rounded-xl p-3.5 space-y-2 text-xs border border-gray-100">
                <div className="flex justify-between">
                  <span className="text-gray-500">Faculty:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedRequestModal.facultyName} ({selectedRequestModal.department})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Schedule:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedRequestModal.date} · {selectedRequestModal.time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Location:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedRequestModal.location}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Last updated:</span>
                  <span className="text-gray-600">
                    {selectedRequestModal.updated}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedRequestModal(null)}
                className="cursor-pointer px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Close
              </button>
              {selectedRequestModal.status !== "Completed" &&
                selectedRequestModal.status !== "Declined" &&
                selectedRequestModal.status !== "Cancelled" && (
                  <Link
                    href={`/facultylink/student/messages?req=${selectedRequestModal.id}`}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0d381e] hover:bg-[#14532D] rounded-lg shadow-xs"
                  >
                    Open Conversation
                  </Link>
                )}
            </div>
          </div>
        </div>
      )}
    </StudentPortalShell>
  );
}
