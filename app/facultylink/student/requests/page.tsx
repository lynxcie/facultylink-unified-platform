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
import { getTodayDateString, isSlotInPast } from "@/lib/bookingTime";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";
import type { DbLearningAssessment } from "@/app/api/learning/assessments/route";
import type { DbAssessmentAttempt } from "@/app/api/learning/attempts/route";

type TabKey = "requests" | "appointments" | "history" | "feedback";
type StatusFilter =
  | "All"
  | "Pending"
  | "Approved"
  | "Declined"
  | "Alternative Time Proposed"
  | "Completed"
  | "Cancelled";

export default function MyAcademicSupportPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("requests");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const currentUserId = currentUser?.id;
  const [dbRequests, setDbRequests] = useState<DbConsultationRequest[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [dbAssessments, setDbAssessments] = useState<DbLearningAssessment[]>([]);
  const [dbAttempts, setDbAttempts] = useState<DbAssessmentAttempt[]>([]);
  const [todayStr, setTodayStr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setTodayStr(getTodayDateString());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const fetchStudentRequests = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const [reqRes, assessRes, attRes] = await Promise.all([
        fetch(`/api/consultations/requests?studentId=${encodeURIComponent(currentUserId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/learning/assessments?studentId=${encodeURIComponent(currentUserId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/learning/attempts?studentId=${encodeURIComponent(currentUserId)}`, {
          cache: "no-store",
        }),
      ]);
      if (!reqRes.ok) {
        setLoadError(true);
        return;
      }
      const data = await reqRes.json();
      if (data.success && Array.isArray(data.requests)) {
        setDbRequests(data.requests as DbConsultationRequest[]);
        setHasLoaded(true);
        setLoadError(false);
      } else {
        setLoadError(true);
      }
      if (assessRes.ok) {
        const asData = await assessRes.json();
        if (asData.success && Array.isArray(asData.assessments)) {
          setDbAssessments(asData.assessments as DbLearningAssessment[]);
        }
      }
      if (attRes.ok) {
        const aData = await attRes.json();
        if (aData.success && Array.isArray(aData.attempts)) {
          setDbAttempts(aData.attempts as DbAssessmentAttempt[]);
        }
      }
    } catch {
      setLoadError(true);
    }
  }, [currentUserId]);

  const attemptedAssessmentIds = new Set(dbAttempts.map((a) => a.assessmentId));
  const getFacultyAssessmentState = (
    facultyId: string,
    topic: string
  ): "pending" | "completed" | "none" => {
    const facultyAssessments = dbAssessments.filter((a) => a.facultyId === facultyId);
    if (facultyAssessments.length === 0) return "none";

    const normTopic = topic.trim().toLowerCase();
    const topicMatched = normTopic
      ? facultyAssessments.filter((a) => {
          const subj = a.subject.trim().toLowerCase();
          return subj === normTopic || subj.includes(normTopic) || normTopic.includes(subj);
        })
      : [];

    if (topicMatched.length > 0) {
      return topicMatched.some((a) => !attemptedAssessmentIds.has(a.id))
        ? "pending"
        : "completed";
    }

    // No subject-matched assessment: show Take Assessment if another quiz is pending, otherwise hide
    return facultyAssessments.some((a) => !attemptedAssessmentIds.has(a.id))
      ? "pending"
      : "none";
  };

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchStudentRequests();
    }, 0);
    const onFocus = () => {
      void fetchStudentRequests();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void fetchStudentRequests();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [fetchStudentRequests]);

  const requests: (AcademicSupportRequest & {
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
    facultyInitials: toInitials(r.facultyName),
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

  const [selectedDetails, setSelectedDetails] =
    useState<AcademicSupportRequest | null>(null);
  const [cancelTarget, setCancelTarget] =
    useState<AcademicSupportRequest | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [studentActionMsg, setStudentActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleRespondProposedTime = async (
    requestId: string,
    newStatus: "Approved" | "Cancelled",
    customSuccessMsg?: string
  ) => {
    setStudentActionMsg(null);
    try {
      const res = await fetch("/api/consultations/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId, status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStudentActionMsg({
          type: "error",
          text: data.message || "Could not update request.",
        });
        return;
      }
      await fetchStudentRequests();
      setStudentActionMsg({
        type: "success",
        text:
          customSuccessMsg ||
          (newStatus === "Approved"
            ? "Proposed alternative time accepted! Your appointment is now confirmed."
            : "Proposed time declined and request cancelled."),
      });
      setTimeout(() => setStudentActionMsg(null), 4000);
    } catch {
      setStudentActionMsg({
        type: "error",
        text: "Could not reach the server. Please try again.",
      });
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    await handleRespondProposedTime(
      cancelTarget.id,
      "Cancelled",
      "Consultation cancelled. The time slot has been released for other students."
    );
    setIsCancelling(false);
    setCancelTarget(null);
    if (selectedDetails?.id === cancelTarget.id) {
      setSelectedDetails(null);
    }
  };

  // Feedback form state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSubmittedSuccess, setFeedbackSubmittedSuccess] = useState(false);
  const [feedbackTargetId, setFeedbackTargetId] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);

  const statusOptions: StatusFilter[] = [
    "All",
    "Pending",
    "Approved",
    "Declined",
    "Alternative Time Proposed",
    "Completed",
    "Cancelled",
  ];

  const filteredRequests = requests.filter((req) => {
    if (statusFilter === "All") return true;
    return req.status === statusFilter;
  });

  // Appointments: Active scheduled consultations (Approved)
  const appointments = requests.filter((r) => r.status === "Approved");

  // History: Completed or past consultations
  const completedHistory = requests.filter((r) => r.status === "Completed");

  // Completed consultations still awaiting feedback
  const feedbackDue = completedHistory.filter((r) => !r.feedback);
  const selectedFeedbackTarget =
    feedbackDue.find((r) => r.id === feedbackTargetId) ?? feedbackDue[0];

  // Submitted feedbacks list (real data from MySQL)
  const feedbacksList = requests
    .filter((r) => r.feedback)
    .map((r) => ({
      requestId: r.id,
      topic: r.topic,
      rating: r.feedback?.rating ?? 0,
      comment: r.feedback?.comment ?? "",
      submittedAt: r.feedback?.submittedAt || r.updated,
    }));

  const handleSaveFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFeedbackTarget || isSavingFeedback) return;
    setFeedbackError("");
    setIsSavingFeedback(true);
    try {
      const res = await fetch("/api/consultations/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedFeedbackTarget.id,
          feedback: { rating: feedbackRating, comment: feedbackComment.trim() },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackError(data.message || "Could not save feedback.");
        return;
      }
      await fetchStudentRequests();
      setFeedbackSubmittedSuccess(true);
      setFeedbackComment("");
      setFeedbackTargetId("");
      setTimeout(() => setFeedbackSubmittedSuccess(false), 2000);
    } catch {
      setFeedbackError("Could not reach the server. Please try again.");
    } finally {
      setIsSavingFeedback(false);
    }
  };

  return (
    <StudentPortalShell activeKey="requests" crumbTitle="My Academic Support">
      <div className="space-y-7">
        {/* Top Header Block */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            MY ACADEMIC SUPPORT
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Requests, appointments, and outcomes
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Everything connected to your support journey, organized in one section.
          </p>
        </div>

        {/* Main 4 Tabs matching Figma */}
        <div className="flex flex-wrap items-center gap-2 bg-gray-100/70 p-1.5 rounded-2xl w-fit">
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
            onClick={() => setActiveTab("appointments")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "appointments"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Appointments
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "history"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            History &amp; Records
          </button>
          <button
            onClick={() => setActiveTab("feedback")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "feedback"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Feedback
          </button>
        </div>

        {/* TAB 1: REQUESTS */}
        {activeTab === "requests" && (
          <div className="space-y-6">
            {studentActionMsg && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-semibold ${
                  studentActionMsg.type === "error"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {studentActionMsg.text}
              </div>
            )}
            {/* Status Filter Pills matching Figma */}
            <div className="flex flex-wrap items-center gap-2">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    statusFilter === status
                      ? "bg-emerald-100/80 text-[#52642D] border border-emerald-600 shadow-2xs"
                      : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {loadError && (
              <div className="p-3.5 rounded-xl border text-xs font-semibold bg-red-50 text-red-700 border-red-200">
                Could not reach the server. Showing the last loaded data; retrying automatically.
              </div>
            )}
            {/* Request Cards List matching Figma */}
            {!hasLoaded ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-2xs">
                <p className="text-sm font-semibold text-gray-700">Loading your requests...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-2xs">
                <p className="text-sm font-semibold text-gray-700">No requests found with status &quot;{statusFilter}&quot;</p>
                <p className="text-xs text-gray-400 mt-1">Try selecting &quot;All&quot; or creating a new request from Find Faculty.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((req) => {
                  const proposedExpired = Boolean(
                    todayStr &&
                      req.status === "Alternative Time Proposed" &&
                      req.slotDate &&
                      req.startTime &&
                      isSlotInPast(req.slotDate, req.startTime)
                  );
                  const sessionEnded = Boolean(
                    todayStr &&
                      req.status === "Approved" &&
                      req.slotDate &&
                      req.endTime &&
                      isSlotInPast(req.slotDate, req.endTime)
                  );
                  return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:shadow-xs transition"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-bold text-[#556830]">
                          {req.id}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            req.status === "Approved"
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : req.status === "Completed"
                              ? "bg-blue-50 text-blue-800 border border-blue-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {req.status}
                        </span>
                        {proposedExpired && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                            Proposed time passed
                          </span>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-gray-900">
                        {req.topic}
                      </h3>
                      <p className="text-xs text-gray-500 max-w-2xl">
                        {req.description}
                      </p>

                      {/* Sub row with icons */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <span>{req.facultyName}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{req.date} · {req.time}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-400">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>Updated {req.updated}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      {req.status === "Alternative Time Proposed" && (
                        <>
                          <button
                            type="button"
                            disabled={proposedExpired}
                            title={
                              proposedExpired
                                ? "This proposed time has already passed and can no longer be accepted."
                                : "Accept this proposed schedule"
                            }
                            onClick={() => handleRespondProposedTime(req.id, "Approved")}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shadow-2xs ${
                              proposedExpired
                                ? "bg-gray-100 border border-gray-200 text-gray-400 cursor-not-allowed"
                                : "cursor-pointer bg-[#52642D] text-white hover:bg-[#556830]"
                            }`}
                          >
                            Accept Time
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondProposedTime(req.id, "Cancelled")}
                            className="cursor-pointer px-3.5 py-2 bg-white border border-red-200 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition shadow-2xs"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {req.status === "Completed" && (
                        <>
                          {getFacultyAssessmentState(req.facultyId, req.topic) === "pending" ? (
                            <Link
                              href="/facultylink/student/learning-hub?tab=assessments"
                              className="px-3.5 py-2 bg-[#52642D] text-white rounded-xl text-xs font-semibold hover:bg-[#556830] transition shadow-2xs"
                            >
                              Take Assessment
                            </Link>
                          ) : getFacultyAssessmentState(req.facultyId, req.topic) === "completed" ? (
                            <span className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
                              Assessment Completed
                            </span>
                          ) : null}
                          {req.feedback ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                              Feedback Sent ({req.feedback.rating}/5)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setFeedbackTargetId(req.id);
                                setActiveTab("feedback");
                              }}
                              className="cursor-pointer px-3.5 py-2 bg-amber-50 border border-amber-300 rounded-xl text-xs font-semibold text-amber-900 hover:bg-amber-100 transition shadow-2xs"
                            >
                              Give Feedback
                            </button>
                          )}
                        </>
                      )}
                      {(req.status === "Pending" || req.status === "Approved") && (
                        <button
                          type="button"
                          disabled={sessionEnded}
                          title={
                            sessionEnded
                              ? "This appointment's scheduled time has already ended."
                              : "Cancel this consultation request"
                          }
                          onClick={() => setCancelTarget(req)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shadow-2xs ${
                            sessionEnded
                              ? "bg-gray-100 border border-gray-200 text-gray-400 cursor-not-allowed"
                              : "cursor-pointer bg-white border border-red-200 text-red-600 hover:bg-red-50"
                          }`}
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedDetails(req)}
                        className="cursor-pointer px-4 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-2xs"
                      >
                        Open Details
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: APPOINTMENTS */}
        {activeTab === "appointments" && (
          <div className="space-y-4">
            {studentActionMsg && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-semibold ${
                  studentActionMsg.type === "error"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {studentActionMsg.text}
              </div>
            )}
            {appointments.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-2xs">
                <p className="text-sm font-semibold text-gray-700">No active appointments scheduled</p>
                <p className="text-xs text-gray-400 mt-1">Once a faculty member approves your request, it will appear here.</p>
              </div>
            ) : (
              appointments.map((req) => {
                const sessionEnded = Boolean(
                  todayStr &&
                    req.slotDate &&
                    req.endTime &&
                    isSlotInPast(req.slotDate, req.endTime)
                );
                return (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:shadow-xs transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#556830]">
                        {req.id}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {req.status}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                      {req.topic}
                    </h3>
                    <p className="text-xs text-gray-500 max-w-2xl">
                      {req.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>{req.facultyName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{req.date} · {req.time}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Updated {req.updated}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                    <Link
                      href={`/facultylink/student/messages?req=${req.id}`}
                      className="px-5 py-2.5 bg-[#52642D] text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#556830] shadow-xs transition"
                    >
                      Open Conversation
                    </Link>
                    <button
                      type="button"
                      disabled={sessionEnded}
                      title={
                        sessionEnded
                          ? "This appointment's scheduled time has already ended."
                          : "Cancel this appointment"
                      }
                      onClick={() => setCancelTarget(req)}
                      className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                        sessionEnded
                          ? "bg-gray-100 border border-gray-200 text-gray-400 cursor-not-allowed"
                          : "cursor-pointer bg-white border border-red-200 text-red-600 hover:bg-red-50"
                      }`}
                    >
                      Cancel Appointment
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: HISTORY & RECORDS */}
        {activeTab === "history" && (
          <div className="space-y-6">
            {/* Completed Consultations */}
            <div className="space-y-4">
              {completedHistory.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:shadow-xs transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#556830]">
                        {req.id}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {req.status}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                      {req.topic}
                    </h3>
                    <p className="text-xs text-gray-500 max-w-2xl">
                      {req.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>{req.facultyName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{req.date} · {req.time}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Updated {req.updated}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {getFacultyAssessmentState(req.facultyId, req.topic) === "pending" ? (
                      <Link
                        href="/facultylink/student/learning-hub?tab=assessments"
                        className="px-3.5 py-2 bg-[#52642D] text-white rounded-xl text-xs font-semibold hover:bg-[#556830] transition shadow-2xs"
                      >
                        Take Assessment
                      </Link>
                    ) : getFacultyAssessmentState(req.facultyId, req.topic) === "completed" ? (
                      <span className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
                        Assessment Completed
                      </span>
                    ) : null}
                    {req.feedback ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                        Feedback Sent ({req.feedback.rating}/5)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedbackTargetId(req.id);
                          setActiveTab("feedback");
                        }}
                        className="cursor-pointer px-3.5 py-2 bg-amber-50 border border-amber-300 rounded-xl text-xs font-semibold text-amber-900 hover:bg-amber-100 transition shadow-2xs"
                      >
                        Give Feedback
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Assessment Results Card matching Figma */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
              <h3 className="text-base font-bold text-gray-900 mb-4">
                Assessment results
              </h3>

              <div className="space-y-3">
                {dbAttempts.length === 0 ? (
                  <p className="text-xs text-gray-400 py-2">
                    No completed assessments yet. Visit the Learning Hub to take an assessment.
                  </p>
                ) : (
                  dbAttempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50/70 border border-gray-100"
                    >
                      <div>
                        <div className="text-sm font-bold text-gray-900">
                          {attempt.assessmentTitle}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {attempt.facultyName} &bull;{" "}
                          {new Date(attempt.completedAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {attempt.score}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FEEDBACK */}
        {activeTab === "feedback" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Submit feedback matching Figma */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 mb-4">
                  Submit feedback
                </h3>

                {feedbackDue.length === 0 ? (
                  <div className="border border-dashed border-gray-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center my-4">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <h4 className="text-sm font-bold text-gray-800 mb-1">
                      {hasLoaded ? "No feedback due" : "Loading consultations..."}
                    </h4>
                    <p className="text-xs text-gray-500 max-w-xs">
                      Feedback becomes available after a consultation is marked completed.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 mb-2">
                    You have {feedbackDue.length} completed consultation
                    {feedbackDue.length === 1 ? "" : "s"} awaiting feedback.
                  </p>
                )}
              </div>

              {/* Feedback form for a completed consultation */}
              {feedbackDue.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <form onSubmit={handleSaveFeedback} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs text-gray-600">Completed consultation:</label>
                    <select
                      value={selectedFeedbackTarget?.id ?? ""}
                      onChange={(e) => setFeedbackTargetId(e.target.value)}
                      className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                    >
                      {feedbackDue.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.id} · {r.topic} · {r.facultyName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Rating for this session:</span>
                    <select
                      value={feedbackRating}
                      onChange={(e) => setFeedbackRating(Number(e.target.value))}
                      className="px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                    >
                      <option value={5}>5 / 5 - Outstanding</option>
                      <option value={4}>4 / 5 - Very Good</option>
                      <option value={3}>3 / 5 - Satisfactory</option>
                      <option value={2}>2 / 5 - Needs Improvement</option>
                      <option value={1}>1 / 5 - Poor</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Add optional comment for your completed session..."
                    className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl"
                  />
                  {feedbackError && (
                    <div className="p-2.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold">
                      {feedbackError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={isSavingFeedback}
                    className="w-full py-2 bg-[#52642D] text-white text-xs font-semibold rounded-xl hover:bg-[#556830] disabled:opacity-60 transition"
                  >
                    {feedbackSubmittedSuccess
                      ? "Feedback Saved!"
                      : isSavingFeedback
                      ? "Saving..."
                      : "Submit Session Feedback"}
                  </button>
                </form>
              </div>
              )}
              {feedbackSubmittedSuccess && feedbackDue.length === 0 && (
                <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold">
                  Feedback saved!
                </div>
              )}
            </div>

            {/* Right Column: Submitted feedback matching Figma */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs">
              <h3 className="text-base font-bold text-gray-900 mb-4">
                Submitted feedback
              </h3>

              <div className="space-y-4">
                {feedbacksList.length === 0 && (
                  <p className="text-xs text-gray-400 py-2">
                    {hasLoaded ? "No feedback submitted yet." : "Loading..."}
                  </p>
                )}
                {feedbacksList.map((fb) => (
                  <div
                    key={fb.requestId}
                    className="p-4 rounded-xl bg-gray-50/70 border border-gray-100 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-900">
                        {fb.topic}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#8DA654]/20 text-[#855d04] border border-[#B9CA96]/40">
                        {fb.rating}/5
                      </span>
                    </div>

                    <p className="text-xs text-gray-600 italic">
                      &quot;{fb.comment}&quot;
                    </p>

                    <div className="text-[11px] text-gray-400">
                      {fb.submittedAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-[#556830] bg-emerald-50 px-2.5 py-1 rounded-full">
                  {selectedDetails.id}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {selectedDetails.status}
                </span>
              </div>
              <button
                onClick={() => setSelectedDetails(null)}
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
                  {selectedDetails.topic}
                </h4>
                <p className="text-sm text-gray-600 mt-1">
                  {selectedDetails.description}
                </p>
              </div>

              <div className="bg-[#F8FAFC] rounded-xl p-3.5 space-y-2 text-xs border border-gray-100">
                <div className="flex justify-between">
                  <span className="text-gray-500">Faculty:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedDetails.facultyName} ({selectedDetails.department})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Schedule:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedDetails.date} · {selectedDetails.time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Location:</span>
                  <span className="font-semibold text-gray-800">
                    {selectedDetails.location}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Last updated:</span>
                  <span className="text-gray-600">
                    {selectedDetails.updated}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2.5">
              {(selectedDetails.status === "Pending" ||
                selectedDetails.status === "Approved") && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(selectedDetails)}
                  className="cursor-pointer mr-auto px-4 py-2 text-xs font-semibold text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition"
                >
                  {selectedDetails.status === "Approved"
                    ? "Cancel Appointment"
                    : "Cancel Request"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDetails(null)}
                className="cursor-pointer px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Close
              </button>
              {selectedDetails.status === "Completed" ? (
                <>
                  {!selectedDetails.feedback && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeedbackTargetId(selectedDetails.id);
                        setSelectedDetails(null);
                        setActiveTab("feedback");
                      }}
                      className="cursor-pointer px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-lg transition"
                    >
                      Give Feedback
                    </button>
                  )}
                  <Link
                    href="/facultylink/student/learning-hub?tab=assessments"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#52642D] hover:bg-[#556830] rounded-lg shadow-xs"
                  >
                    Take Assessment
                  </Link>
                </>
              ) : selectedDetails.status !== "Declined" &&
                selectedDetails.status !== "Cancelled" ? (
                <Link
                  href={`/facultylink/student/messages?req=${selectedDetails.id}`}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#52642D] hover:bg-[#556830] rounded-lg shadow-xs"
                >
                  Open Conversation
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                  Cancel Consultation
                </div>
                <h4 className="text-lg font-extrabold text-gray-900 mt-0.5">
                  Cancel {cancelTarget.topic}?
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="cursor-pointer p-1 text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              This will mark <span className="font-semibold text-gray-900">{cancelTarget.id}</span> ({cancelTarget.date} · {cancelTarget.time} with <span className="font-semibold text-gray-900">{cancelTarget.facultyName}</span>) as <span className="font-semibold text-red-600">Cancelled</span> and release the time slot so other students can book it. You can also send a quick message in <span className="font-semibold text-gray-800">Messages</span> to let your faculty know.
            </p>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={isCancelling}
                className="cursor-pointer px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
              >
                Keep Schedule
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="cursor-pointer px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60 transition"
              >
                {isCancelling ? "Cancelling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentPortalShell>
  );
}
