"use client";

import React, { useState, useEffect, useCallback, useSyncExternalStore, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import FacultyPortalShell from "@/components/facultylink/faculty/FacultyPortalShell";
import type {
  AcademicSupportRequest,
  FacultyAvailabilitySlot,
} from "@/lib/studentPortalData";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import {
  getTodayDateString,
  isSlotInPast,
  isEndAfterStart,
  formatSlotDateDisplay,
  formatTime12h,
} from "@/lib/bookingTime";
import type { DbFacultySlot } from "@/app/api/consultations/slots/route";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

type ConsultationTab = "requests" | "availability" | "history";
type RequestFilter =
  | "All"
  | "Pending"
  | "Approved"
  | "Declined"
  | "Alternative Time Proposed"
  | "Completed"
  | "Cancelled";

function FacultyConsultationsInner() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<ConsultationTab>(
    tabParam === "availability" || tabParam === "history" ? tabParam : "requests"
  );
  const [activeFilter, setActiveFilter] = useState<RequestFilter>("All");

  useEffect(() => {
    if (tabParam === "availability" || tabParam === "history" || tabParam === "requests") {
      const t = setTimeout(() => setActiveTab(tabParam), 0);
      return () => clearTimeout(t);
    }
  }, [tabParam]);

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );
  const currentUserId = currentUser?.id;

  const [dbSlots, setDbSlots] = useState<DbFacultySlot[]>([]);
  const [dbRequests, setDbRequests] = useState<DbConsultationRequest[]>([]);

  // Form state for adding availability (real YYYY-MM-DD + 24h HH:mm)
  // Computed in useEffect so Next.js 16 Cache Components prerender never calls new Date() during render
  const [todayStr, setTodayStr] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newStartTime, setNewStartTime] = useState("09:00");
  const [newEndTime, setNewEndTime] = useState("10:00");
  const [newLocation, setNewLocation] = useState("Faculty Office");
  const [formFeedback, setFormFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Modal state for Propose Alternative Time
  const [altModalReq, setAltModalReq] = useState<
    (AcademicSupportRequest & { studentName?: string; slotDate?: string; startTime?: string; endTime?: string }) | null
  >(null);
  const [altDate, setAltDate] = useState("");
  const [altStartTime, setAltStartTime] = useState("09:00");
  const [altEndTime, setAltEndTime] = useState("10:00");
  const [altLocation, setAltLocation] = useState("Faculty Office");
  const [altError, setAltError] = useState<string | null>(null);
  const [altSubmitting, setAltSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const today = getTodayDateString();
      setTodayStr(today);
      setNewDate((prev) => prev || today);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const fetchFacultyData = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const [slotsRes, reqRes] = await Promise.all([
        fetch(`/api/consultations/slots?facultyId=${encodeURIComponent(currentUserId)}`, { cache: "no-store" }),
        fetch(`/api/consultations/requests?facultyId=${encodeURIComponent(currentUserId)}`, { cache: "no-store" }),
      ]);
      if (slotsRes.ok) {
        const sData = await slotsRes.json();
        if (sData.success) {
          setDbSlots(sData.slots as DbFacultySlot[]);
        }
      }
      if (reqRes.ok) {
        const rData = await reqRes.json();
        if (rData.success) {
          setDbRequests(rData.requests as DbConsultationRequest[]);
        }
      }
    } catch {
      // ignore transient errors
    }
  }, [currentUserId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchFacultyData();
    }, 0);
    const onFocus = () => {
      void fetchFacultyData();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void fetchFacultyData();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchFacultyData]);

  // Live MySQL views (no localStorage fallback)
  const requests: (AcademicSupportRequest & {
    studentName?: string;
    slotDate?: string;
    startTime?: string;
    endTime?: string;
  })[] = dbRequests.map((r) => ({
    id: r.id,
    topic: r.topic,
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
    studentName: r.studentName,
    slotDate: r.slotDate,
    startTime: r.startTime,
    endTime: r.endTime,
    feedback: r.feedback
      ? {
          rating: r.feedback.rating,
          comment: r.feedback.comment,
          submittedAt: r.feedback.submittedAt
            ? new Date(r.feedback.submittedAt).toLocaleString()
            : "",
        }
      : undefined,
  }));

  const upcomingAvailableDbSlots = todayStr
    ? dbSlots.filter((s) => {
        if (s.status !== "Available" || isSlotInPast(s.slotDate, s.startTime)) {
          return false;
        }
        // Exclude slots already occupied by another Pending, Approved, or Alternative Time Proposed request
        const heldByOther = dbRequests.some(
          (r) =>
            r.id !== altModalReq?.id &&
            (r.status === "Pending" ||
              r.status === "Approved" ||
              r.status === "Alternative Time Proposed") &&
            r.slotDate === s.slotDate &&
            r.startTime < s.endTime &&
            r.endTime > s.startTime
        );
        return !heldByOther;
      })
    : [];

  const slots: (FacultyAvailabilitySlot & {
    location: string;
    bookedReason?: "confirmed" | "proposed";
    pendingCount: number;
  })[] = dbSlots.map((s) => ({
    id: s.id,
    date: formatSlotDateDisplay(s.slotDate),
    startTime: formatTime12h(s.startTime),
    endTime: formatTime12h(s.endTime),
    status: s.status === "Booked" ? "Booked" : "Available",
    bookedBy: s.bookedBy,
    bookedRequestId: s.bookedRequestId,
    bookedReason: s.bookedReason,
    location: s.location || "Faculty Office",
    pendingCount: s.pendingCount ?? 0,
  }));

  // Filter requests
  const filterOptions: RequestFilter[] = [
    "All",
    "Pending",
    "Approved",
    "Declined",
    "Alternative Time Proposed",
    "Completed",
    "Cancelled",
  ];

  const filteredRequests = requests.filter((r) => {
    if (activeFilter === "All") return true;
    return r.status === activeFilter;
  });

  const completedRequests = requests.filter((r) => r.status === "Completed");

  const handleUpdateStatus = async (
    requestId: string,
    newStatus: AcademicSupportRequest["status"]
  ) => {
    setActionError(null);
    try {
      const res = await fetch("/api/consultations/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId, status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.message || "Could not update consultation status.");
        return;
      }
      await fetchFacultyData();
    } catch {
      setActionError("Could not reach the server. Please try again.");
    }
  };

  const openAltTimeModal = (
    req: AcademicSupportRequest & {
      studentName?: string;
      slotDate?: string;
      startTime?: string;
      endTime?: string;
    }
  ) => {
    setActionError(null);
    setActionSuccess(null);
    setAltError(null);
    setAltModalReq(req);

    // Pre-fill with the first upcoming available slot if one exists, otherwise today
    if (upcomingAvailableDbSlots.length > 0) {
      const first = upcomingAvailableDbSlots[0];
      setAltDate(first.slotDate);
      setAltStartTime(first.startTime);
      setAltEndTime(first.endTime);
      setAltLocation(first.location || req.location || "Faculty Office");
    } else {
      setAltDate(todayStr || getTodayDateString());
      setAltStartTime("09:00");
      setAltEndTime("10:00");
      setAltLocation(req.location || "Faculty Office");
    }
  };

  const handleSubmitAltTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!altModalReq) return;
    setAltError(null);

    if (!altDate.trim() || !altStartTime.trim() || !altEndTime.trim()) {
      setAltError("Please select a proposed date, start time, and end time.");
      return;
    }

    if (isSlotInPast(altDate, altStartTime)) {
      setAltError(
        "Cannot propose a date or time that has already passed. Please choose an upcoming date and time."
      );
      return;
    }

    if (!isEndAfterStart(altStartTime, altEndTime)) {
      setAltError("End time must be later than start time.");
      return;
    }

    setAltSubmitting(true);
    try {
      const res = await fetch("/api/consultations/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: altModalReq.id,
          status: "Alternative Time Proposed",
          slotDate: altDate,
          startTime: altStartTime,
          endTime: altEndTime,
          location: altLocation.trim() || "Faculty Office",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAltError(data.message || "Could not propose alternative time.");
        return;
      }
      await fetchFacultyData();

      setActionSuccess(
        `Proposed alternative time (${formatSlotDateDisplay(altDate)} • ${formatTime12h(altStartTime)} – ${formatTime12h(altEndTime)}) sent to ${altModalReq.studentName || "the student"}.`
      );
      setAltModalReq(null);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch {
      setAltError("Could not reach the server. Please try again.");
    } finally {
      setAltSubmitting(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormFeedback(null);

    if (!currentUser?.id) {
      setFormFeedback({ type: "error", text: "Please sign in as a faculty member to add slots." });
      return;
    }

    if (!newDate.trim() || !newStartTime.trim() || !newEndTime.trim()) {
      setFormFeedback({ type: "error", text: "Please specify date, start time, and end time." });
      return;
    }

    if (isSlotInPast(newDate, newStartTime)) {
      setFormFeedback({
        type: "error",
        text: "Cannot add a slot in the past. Please pick a future date and time.",
      });
      return;
    }

    if (!isEndAfterStart(newStartTime, newEndTime)) {
      setFormFeedback({
        type: "error",
        text: "End time must be later than start time.",
      });
      return;
    }

    try {
      const res = await fetch("/api/consultations/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyId: currentUser.id,
          facultyName: currentUser.name,
          slotDate: newDate,
          startTime: newStartTime,
          endTime: newEndTime,
          location: newLocation.trim() || "Faculty Office",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormFeedback({
          type: "error",
          text: data.message || "Could not add consultation slot.",
        });
        return;
      }
      await fetchFacultyData();
      setFormFeedback({
        type: "success",
        text: "Upcoming consultation slot saved! Students can now request this time.",
      });
      setTimeout(() => setFormFeedback(null), 4000);
    } catch {
      setFormFeedback({ type: "error", text: "Could not reach the server. Please try again." });
    }
  };

  const handleRemoveSlot = async (slotId: string) => {
    setFormFeedback(null);
    try {
      const res = await fetch(`/api/consultations/slots?id=${encodeURIComponent(slotId)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormFeedback({
          type: "error",
          text: data.message || "Could not remove consultation slot.",
        });
        return;
      }
      await fetchFacultyData();
    } catch {
      setFormFeedback({ type: "error", text: "Could not reach the server. Please try again." });
    }
  };

  return (
    <FacultyPortalShell
      activeKey="consultations"
      crumbTitle="Consultation Management"
    >
      <div className="space-y-6">
        {/* Top Header Block matching Figma Screenshots */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            CONSULTATION MANAGEMENT
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Student consultation schedules and history
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review incoming requests, manage active appointments, and update consultation records.
          </p>
        </div>

        {/* 3 Main Tabs matching Figma Screenshots 6, 7, 8 */}
        <div className="flex items-center gap-2 bg-gray-100/70 p-1.5 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "requests"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Requests
          </button>
          <button
            onClick={() => setActiveTab("availability")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "availability"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Availability &amp; Schedule
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "history"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Consultation History
          </button>
        </div>

        {/* TAB 1: REQUESTS (Screenshot 6) */}
        {activeTab === "requests" && (
          <div className="space-y-5">
            {actionError && (
              <div className="p-3.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                {actionSuccess}
              </div>
            )}
            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {filterOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setActiveFilter(opt)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    activeFilter === opt
                      ? "bg-[#52642D] text-white shadow-2xs"
                      : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {/* Requests List */}
            {filteredRequests.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 border border-gray-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-gray-50 text-gray-400 mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-bold text-gray-800">
                  No consultation requests found
                </h3>
                <p className="text-xs text-gray-500">
                  There are currently no requests matching the &ldquo;{activeFilter}&rdquo; status.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((req) => {
                  const overlappingConflict =
                    req.status === "Pending" && req.slotDate && req.startTime && req.endTime
                      ? requests.find(
                          (other) =>
                            other.id !== req.id &&
                            (other.status === "Approved" ||
                              other.status === "Alternative Time Proposed") &&
                            other.slotDate === req.slotDate &&
                            other.startTime &&
                            other.endTime &&
                            other.startTime < req.endTime! &&
                            other.endTime > req.startTime!
                        )
                      : undefined;
                  const isPastSlot = Boolean(
                    todayStr &&
                      req.slotDate &&
                      req.startTime &&
                      (req.status === "Pending" || req.status === "Alternative Time Proposed") &&
                      isSlotInPast(req.slotDate, req.startTime)
                  );
                  const approveDisabled =
                    req.status === "Pending" && (Boolean(overlappingConflict) || isPastSlot);
                  const completeDisabled =
                    req.status === "Approved" &&
                    (!todayStr ||
                      (Boolean(req.slotDate && req.endTime) &&
                        !isSlotInPast(req.slotDate!, req.endTime!)));

                  return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4 hover:shadow-xs transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-gray-100 text-gray-700">
                          {req.id}
                        </span>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                            req.status === "Approved"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : req.status === "Pending"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : req.status === "Completed"
                              ? "bg-blue-50 text-blue-800 border-blue-200"
                              : req.status === "Cancelled"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-gray-100 text-gray-700 border-gray-200"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <span className="text-xs text-gray-400">
                        Updated {req.updated}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {req.topic}
                      </h3>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                        {req.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-gray-100 text-xs text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <span className="font-medium text-gray-800">{req.studentName || "Student"}</span>
                        <span className="text-gray-400">({req.department})</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <span>{req.date} &bull; {req.time}</span>
                        {todayStr &&
                          req.slotDate &&
                          req.startTime &&
                          (req.status === "Pending" || req.status === "Alternative Time Proposed") &&
                          isSlotInPast(req.slotDate, req.startTime) && (
                            <span className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                              Time passed
                            </span>
                          )}
                        {req.slotDate &&
                          req.startTime &&
                          req.endTime &&
                          (req.status === "Approved" || req.status === "Alternative Time Proposed") &&
                          requests.some(
                            (other) =>
                              other.id !== req.id &&
                              (other.status === "Approved" ||
                                other.status === "Alternative Time Proposed") &&
                              other.slotDate === req.slotDate &&
                              other.startTime &&
                              other.endTime &&
                              other.startTime < req.endTime! &&
                              other.endTime > req.startTime!
                          ) && (
                            <span className="ml-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                              Schedule conflict — change time
                            </span>
                          )}
                      </div>

                      {req.location && (
                        <div className="flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.8}
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.8}
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          <span>{req.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {(req.status === "Pending" ||
                        req.status === "Approved" ||
                        req.status === "Alternative Time Proposed") && (
                        <Link
                          href={`/facultylink/faculty-portal/messages?req=${req.id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#52642D] text-white text-xs font-semibold hover:bg-[#556830] shadow-2xs transition"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                            />
                          </svg>
                          <span>Open Conversation</span>
                        </Link>
                      )}

                      {req.status === "Approved" && (
                        <>
                          <button
                            type="button"
                            disabled={completeDisabled}
                            onClick={() => {
                              if (!completeDisabled) void handleUpdateStatus(req.id, "Completed");
                            }}
                            title={
                              completeDisabled
                                ? "Cannot mark as completed until the scheduled date and time have passed"
                                : "Mark consultation as completed"
                            }
                            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                              completeDisabled
                                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                                : "cursor-pointer bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            Mark Completed
                          </button>
                          <button
                            type="button"
                            onClick={() => openAltTimeModal(req)}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50 transition"
                          >
                            Propose Alternative Time
                          </button>
                        </>
                      )}

                      {req.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            disabled={approveDisabled}
                            onClick={() => {
                              if (!approveDisabled) void handleUpdateStatus(req.id, "Approved");
                            }}
                            title={
                              overlappingConflict
                                ? overlappingConflict.status === "Approved"
                                  ? `Already approved for ${overlappingConflict.studentName || "another student"}`
                                  : `Reserved by alternative time proposal for ${overlappingConflict.studentName || "another student"}`
                                : isPastSlot
                                ? "Requested date and time have already passed"
                                : "Approve request"
                            }
                            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                              approveDisabled
                                ? "bg-gray-200 text-gray-400 border border-gray-200 cursor-not-allowed"
                                : "cursor-pointer bg-[#52642D] text-white hover:bg-[#556830] shadow-2xs"
                            }`}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(req.id, "Declined")}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() => openAltTimeModal(req)}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50 transition"
                          >
                            Propose Alternative Time
                          </button>
                        </>
                      )}

                      {req.status === "Alternative Time Proposed" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openAltTimeModal(req)}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50 transition"
                          >
                            Change Proposed Time
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(req.id, "Declined")}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>

                    {approveDisabled && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
                        <svg className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18.5h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z" />
                        </svg>
                        <span>
                          {overlappingConflict
                            ? overlappingConflict.status === "Approved"
                              ? `Cannot be approved — there is already an ongoing/approved appointment for ${overlappingConflict.studentName || "another student"} (${overlappingConflict.date} • ${overlappingConflict.time}). Please Decline or Propose Alternative Time instead.`
                              : `Cannot be approved — this schedule is already reserved for an alternative time proposal to ${overlappingConflict.studentName || "another student"} (${overlappingConflict.date} • ${overlappingConflict.time}). Please Decline or Propose Alternative Time instead.`
                            : "Cannot be approved — the requested schedule has already passed. Please Decline or Propose Alternative Time instead."}
                        </span>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AVAILABILITY & SCHEDULE (Screenshot 7) */}
        {activeTab === "availability" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Card: Add availability form */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Add availability
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Specify upcoming dates and time windows open for student booking.
                </p>
              </div>

              {formFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium ${
                    formFeedback.type === "error"
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  {formFeedback.text}
                </div>
              )}

              <form onSubmit={handleAddSlot} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Start time
                    </label>
                    <input
                      type="time"
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      End time
                    </label>
                    <input
                      type="time"
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Consultation Location / Mode
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Faculty Office Room 204 or Online (Google Meet)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] shadow-2xs transition"
                  >
                    Add Available Time
                  </button>
                </div>
              </form>
            </div>

            {/* Right Card: Current availability matching Screenshot 7 */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Current availability
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Active consultation slots visible to students on the public directory.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                {slots.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">
                    No consultation slots configured.
                  </p>
                ) : (
                  slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900">
                          {slot.date} &bull; {slot.startTime} &ndash; {slot.endTime}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5 truncate">
                          {slot.location}
                        </div>
                        {slot.bookedBy && (
                          <div className="text-[11px] font-medium text-amber-800 mt-0.5">
                            {slot.bookedReason === "proposed"
                              ? `Proposed to ${slot.bookedBy} (${slot.bookedRequestId})`
                              : `Booked by ${slot.bookedBy} (${slot.bookedRequestId})`}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {slot.status === "Available" && slot.pendingCount > 0 && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {slot.pendingCount} Pending
                          </span>
                        )}
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                            slot.status === "Available"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {slot.status === "Booked" && slot.bookedReason === "proposed"
                            ? "Reserved"
                            : slot.status}
                        </span>

                        {slot.status === "Available" && (
                          <button
                            type="button"
                            disabled={slot.pendingCount > 0}
                            title={
                              slot.pendingCount > 0
                                ? "Resolve pending consultation request(s) before removing this slot."
                                : "Remove this available slot"
                            }
                            onClick={() => handleRemoveSlot(slot.id)}
                            className={`text-xs font-semibold px-2 py-1 rounded transition ${
                              slot.pendingCount > 0
                                ? "text-gray-400 cursor-not-allowed"
                                : "text-red-600 hover:text-red-800 hover:bg-red-50 cursor-pointer"
                            }`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CONSULTATION HISTORY (Screenshot 8) */}
        {activeTab === "history" && (
          <div className="space-y-4">
            {completedRequests.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 border border-gray-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-gray-50 text-gray-400 mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-bold text-gray-800">
                  No completed consultations yet
                </h3>
                <p className="text-xs text-gray-500">
                  Completed sessions and student feedback evaluations will be recorded here.
                </p>
              </div>
            ) : (
              completedRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-gray-100 text-gray-700">
                        {req.id}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200">
                        Completed
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">
                      Finished {req.updated}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {req.topic}
                    </h3>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                      {req.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-gray-100 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.8}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      <span className="font-medium text-gray-800">{req.studentName || "Student"}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.8}
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <span>{req.date} &bull; {req.time}</span>
                    </div>
                  </div>

                  {req.feedback && (
                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-800">
                          Student Feedback &amp; Evaluation
                        </span>
                        <span className="text-xs text-[#D4A72C] font-bold">
                          {"★".repeat(req.feedback.rating)}{" "}
                          <span className="text-gray-500">({req.feedback.rating}/5)</span>
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 italic">
                        &ldquo;{req.feedback.comment}&rdquo;
                      </p>
                      <div className="text-[11px] text-gray-400">
                        Submitted on {req.feedback.submittedAt}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Propose Alternative Time Modal */}
      {altModalReq && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-gray-200 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#556830]">
                  Propose Alternative Schedule
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 mt-0.5">
                  {altModalReq.topic}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  For <span className="font-semibold text-gray-700">{altModalReq.studentName || "Student"}</span> &bull; Current: {altModalReq.date} ({altModalReq.time})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAltModalReq(null)}
                className="cursor-pointer p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
                aria-label="Close modal"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {altError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                {altError}
              </div>
            )}

            {upcomingAvailableDbSlots.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-700">
                  Quick-pick from your upcoming available slots
                </div>
                <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                  {upcomingAvailableDbSlots.map((slot) => {
                    const selected =
                      altDate === slot.slotDate &&
                      altStartTime === slot.startTime &&
                      altEndTime === slot.endTime;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setAltDate(slot.slotDate);
                          setAltStartTime(slot.startTime);
                          setAltEndTime(slot.endTime);
                          setAltLocation(slot.location || "Faculty Office");
                          setAltError(null);
                        }}
                        className={`cursor-pointer px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                          selected
                            ? "bg-[#52642D] text-white border-[#52642D]"
                            : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-emerald-50 hover:border-emerald-300"
                        }`}
                      >
                        {formatSlotDateDisplay(slot.slotDate)} &bull; {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitAltTime} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Proposed Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  min={todayStr || undefined}
                  value={altDate}
                  onChange={(e) => {
                    setAltDate(e.target.value);
                    setAltError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Start Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={altStartTime}
                    onChange={(e) => {
                      setAltStartTime(e.target.value);
                      setAltError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    End Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={altEndTime}
                    onChange={(e) => {
                      setAltEndTime(e.target.value);
                      setAltError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Location / Venue
                </label>
                <input
                  type="text"
                  value={altLocation}
                  onChange={(e) => setAltLocation(e.target.value)}
                  placeholder="e.g. Faculty Office, Room 302, Google Meet"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]/20 focus:border-[#556830]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAltModalReq(null)}
                  className="cursor-pointer px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={altSubmitting}
                  className="cursor-pointer px-5 py-2.5 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] disabled:opacity-60 transition"
                >
                  {altSubmitting ? "Sending..." : "Send Proposed Time"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </FacultyPortalShell>
  );
}

export default function FacultyConsultationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-xs text-gray-500">
          Loading consultations...
        </div>
      }
    >
      <FacultyConsultationsInner />
    </Suspense>
  );
}
