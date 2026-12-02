"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AdminPortalShell from "@/components/facultylink/admin/AdminPortalShell";
import { useLiveUsers } from "@/lib/useLiveUsers";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function AdminDashboardPage() {
  const { dbUsers } = useLiveUsers();
  const [requests, setRequests] = useState<DbConsultationRequest[]>([]);

  const fetchAllRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/consultations/requests", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.requests)) {
        setRequests(data.requests as DbConsultationRequest[]);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchAllRequests();
    }, 0);
    const onFocus = () => {
      void fetchAllRequests();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void fetchAllRequests();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchAllRequests]);

  const totalUsersCount = dbUsers.length;
  const activeFacultyCount = dbUsers.filter(
    (u) => u.role === "faculty" && u.status === "Active" && u.isApproved && u.isPublic
  ).length;

  const completedCount = requests.filter((r) => r.status === "Completed").length;
  const feedbackCount = requests.filter((r) => r.feedback).length;

  const countByStatus = {
    Pending: requests.filter((r) => r.status === "Pending").length,
    Approved: requests.filter((r) => r.status === "Approved").length,
    "Alternative Time Proposed": requests.filter(
      (r) => r.status === "Alternative Time Proposed"
    ).length,
    Completed: requests.filter((r) => r.status === "Completed").length,
    Declined: requests.filter((r) => r.status === "Declined").length,
    Cancelled: requests.filter((r) => r.status === "Cancelled").length,
  };

  const maxCount = Math.max(...Object.values(countByStatus), 1);

  return (
    <AdminPortalShell activeKey="dashboard" crumbTitle="Dashboard">
      <div className="space-y-6">
        {/* Top Header Block */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
              ADMINISTRATOR DASHBOARD
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              System overview
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Live overview across users, faculty profiles, support requests, and outcomes.
            </p>
          </div>
        </div>

        {/* 5 Metric Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Card 1: Total users */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {totalUsersCount}
              </div>
              <div className="text-xs text-gray-500 font-medium leading-tight mt-0.5">
                Total users
              </div>
            </div>
          </div>

          {/* Card 2: Active faculty profiles */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {activeFacultyCount}
              </div>
              <div className="text-xs text-gray-500 font-medium leading-tight mt-0.5">
                Active faculty profiles
              </div>
            </div>
          </div>

          {/* Card 3: Support requests */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {requests.length}
              </div>
              <div className="text-xs text-gray-500 font-medium leading-tight mt-0.5">
                Support requests
              </div>
            </div>
          </div>

          {/* Card 4: Completed consultations */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {completedCount}
              </div>
              <div className="text-xs text-gray-500 font-medium leading-tight mt-0.5">
                Completed consultations
              </div>
            </div>
          </div>

          {/* Card 5: Submitted feedback */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#556830] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900 leading-tight">
                {feedbackCount}
              </div>
              <div className="text-xs text-gray-500 font-medium leading-tight mt-0.5">
                Submitted feedback
              </div>
            </div>
          </div>
        </div>

        {/* Middle Section: Request summary & Recent activity matching Screenshot 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Card: Request summary (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Request summary
              </h3>
              <Link
                href="/facultylink/admin/reports"
                className="text-xs font-semibold text-[#556830] hover:underline"
              >
                Open reports
              </Link>
            </div>

            <div className="space-y-3.5 pt-1">
              {(
                [
                  "Pending",
                  "Approved",
                  "Alternative Time Proposed",
                  "Completed",
                  "Declined",
                  "Cancelled",
                ] as const
              ).map((statusKey) => {
                const count = countByStatus[statusKey];
                const widthPercent = (count / maxCount) * 100;
                return (
                  <div key={statusKey} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-700">
                        {statusKey}
                      </span>
                      <span className="font-bold text-gray-900">{count}</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      {count > 0 && (
                        <div
                          className="bg-[#556830] h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(widthPercent, 12)}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Card: Recent activity (5 cols) matching Screenshot 1 */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-4">
                Recent activity
              </h3>
              {dbUsers.length > 0 ? (
                <ul className="space-y-3">
                  {dbUsers.slice(0, 5).map((u) => (
                    <li
                      key={u.id}
                      className="flex items-center justify-between gap-3 text-xs border-b border-gray-100 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 truncate">{u.name}</div>
                        <div className="text-[11px] text-gray-500 truncate">
                          Registered as <span className="capitalize font-medium">{u.role}</span> · {u.email}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                          u.isVerified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {u.isVerified ? "Verified" : "Pending"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-gray-400 py-6">
                  No recent activity.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 text-xs text-gray-400">
              System event stream
            </div>
          </div>
        </div>

        {/* Bottom Banner Info */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs leading-relaxed">
          All counts and status summaries reflect live records stored in the FacultyLink MySQL database.
        </div>
      </div>
    </AdminPortalShell>
  );
}
