"use client";

import React, { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  subscribeDemoUser,
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
} from "@/lib/authDemo";
import { dbUserToFacultyProfile } from "@/lib/useLiveUsers";
import { formatSlotDateDisplay, formatTime12h } from "@/lib/bookingTime";
import type { PublicDbUser } from "@/app/api/users/route";
import type { DbFacultySlot } from "@/app/api/consultations/slots/route";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function PublicFacultyProfileClient({ facultyId }: { facultyId: string }) {
  const router = useRouter();
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );
  const currentUserId = currentUser?.id;

  const [loading, setLoading] = useState(true);
  const [facultyUser, setFacultyUser] = useState<PublicDbUser | null>(null);
  const [slots, setSlots] = useState<DbFacultySlot[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [avgRating, setAvgRating] = useState<string | null>(null);

  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadData = useCallback(async () => {
    try {
      const studentQuery = currentUserId
        ? `&studentId=${encodeURIComponent(currentUserId)}`
        : "";
      const [usersRes, slotsRes, reqsRes] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch(
          `/api/consultations/slots?facultyId=${encodeURIComponent(facultyId)}${studentQuery}`,
          { cache: "no-store" }
        ),
        fetch(`/api/consultations/requests?facultyId=${encodeURIComponent(facultyId)}`, {
          cache: "no-store",
        }),
      ]);

      if (usersRes.ok) {
        const uData = await usersRes.json();
        if (uData.success && Array.isArray(uData.users)) {
          const found = (uData.users as PublicDbUser[]).find(
            (u) =>
              u.id === facultyId &&
              u.role === "faculty" &&
              u.status === "Active" &&
              u.isApproved &&
              u.isPublic
          );
          setFacultyUser(found || null);
          if (found) {
            const prof = dbUserToFacultyProfile(found);
            const firstTopic = prof.subjects[0] || found.department;
            setSelectedTopic((prev) => prev || firstTopic);
          }
        }
      }

      if (slotsRes.ok) {
        const sData = await slotsRes.json();
        if (sData.success && Array.isArray(sData.slots)) {
          const loaded = sData.slots as DbFacultySlot[];
          setSlots(loaded);
          const firstOpen = loaded.find(
            (s) => s.status === "Available" && !s.requestedByStudent
          );
          setSelectedSlotId((prev) => {
            if (
              prev &&
              loaded.some(
                (s) => s.id === prev && s.status === "Available" && !s.requestedByStudent
              )
            ) {
              return prev;
            }
            return firstOpen ? firstOpen.id : "";
          });
        }
      }

      if (reqsRes.ok) {
        const rData = await reqsRes.json();
        if (rData.success && Array.isArray(rData.requests)) {
          const reqs = rData.requests as DbConsultationRequest[];
          setCompletedCount(reqs.filter((r) => r.status === "Completed").length);
          const rated = reqs.filter((r) => r.feedback);
          if (rated.length > 0) {
            const avg =
              rated.reduce((sum, r) => sum + (r.feedback?.rating || 0), 0) / rated.length;
            setAvgRating(avg.toFixed(1));
          } else {
            setAvgRating(null);
          }
        }
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [facultyId, currentUserId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t0);
  }, [loadData]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
        Loading faculty profile...
      </div>
    );
  }

  if (!facultyUser) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900">Faculty profile not found</h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          This faculty profile may be pending administrator approval, hidden from the public directory, or no longer available.
        </p>
        <Link
          href="/facultylink/faculty"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-[#0d381e] transition"
        >
          ← Back to Faculty Directory
        </Link>
      </div>
    );
  }

  const faculty = dbUserToFacultyProfile(facultyUser);
  const topicOptions = Array.from(
    new Set([...faculty.subjects, ...faculty.expertise].map((s) => s.trim()).filter(Boolean))
  );
  const openSlotsCount = slots.filter(
    (s) => s.status === "Available" && !s.requestedByStudent
  ).length;

  const handleRequestSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!currentUser) {
      router.push(
        `/facultylink/login?redirect=${encodeURIComponent(`/facultylink/faculty/${faculty.id}`)}`
      );
      return;
    }

    if (currentUser.role !== "student") {
      setErrorMsg("Only student accounts can submit consultation support requests.");
      return;
    }

    const chosenSlot = slots.find((s) => s.id === selectedSlotId);
    if (!chosenSlot || chosenSlot.status === "Booked" || chosenSlot.requestedByStudent) {
      setErrorMsg("Please select an available consultation slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/consultations/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: currentUser.id,
          studentName: currentUser.name,
          studentEmail: currentUser.email,
          facultyId: faculty.id,
          facultyName: faculty.name,
          department: faculty.department,
          slotId: chosenSlot.id,
          slotDate: chosenSlot.slotDate,
          startTime: chosenSlot.startTime,
          endTime: chosenSlot.endTime,
          location: chosenSlot.location,
          topic: selectedTopic || topicOptions[0] || faculty.department,
          description: notes.trim() || "Consultation request from Faculty Directory.",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || "Could not submit consultation request.");
        await loadData();
        return;
      }
      setSuccessMsg(
        `Support request ${data.request.id} submitted for ${data.request.dateDisplay} (${data.request.timeDisplay})! Track it in your Student Portal.`
      );
      setNotes("");
      await loadData();
    } catch {
      setErrorMsg("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Breadcrumb Navigation */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-8" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[#14532D] transition-colors">
          Mother Dashboard
        </Link>
        <span>/</span>
        <Link href="/facultylink" className="hover:text-[#14532D] transition-colors">
          FacultyLink
        </Link>
        <span>/</span>
        <Link href="/facultylink/faculty" className="hover:text-[#14532D] transition-colors">
          Faculty Directory
        </Link>
        <span>/</span>
        <span className="text-[#14532D] font-bold">{faculty.name}</span>
      </nav>

      {/* Profile Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Faculty Biography & Qualifications (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-[#14532D] text-white font-black text-2xl flex items-center justify-center border-2 border-[#D4A72C] shadow-md flex-shrink-0">
                {faculty.avatarInitials}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#14532D] border border-emerald-200">
                    {openSlotsCount > 0 ? `${openSlotsCount} Open Slot${openSlotsCount === 1 ? "" : "s"}` : "No Open Slots"}
                  </span>
                  {avgRating && (
                    <span className="text-xs text-[#D4A72C] font-bold">★ {avgRating}</span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14532D] leading-tight">
                  {faculty.name}
                </h1>
                <p className="text-sm font-semibold text-slate-600 mt-0.5">
                  {faculty.title}
                </p>
                <p className="text-xs text-[#64748B]">
                  {faculty.department}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <span className="font-medium">{faculty.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <span className="font-medium">{completedCount} Consultations Completed</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#14532D] mb-3">
              Faculty Biography &amp; Mentorship Focus
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {faculty.bio}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Subjects Handled &amp; Consultation Topics
              </h3>
              <div className="flex flex-wrap gap-2">
                {faculty.subjects.map((subj, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-lg bg-emerald-50 text-[#14532D] border border-emerald-200 text-xs font-semibold"
                  >
                    {subj}
                  </span>
                ))}
              </div>
            </div>

            {faculty.expertise.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Research Focus &amp; Technical Expertise
                </h3>
                <div className="flex flex-wrap gap-2">
                  {faculty.expertise.map((exp, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium"
                    >
                      {exp}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {faculty.qualifications.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#14532D] mb-4">
                Academic Qualifications Summary
              </h2>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                {faculty.qualifications.map((qual, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#D4A72C] mt-1.5 flex-shrink-0" />
                    <span>{qual}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Column: Live MySQL Consultation Booking (5 cols) */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-[#14532D]">
                  Available Consultation Slots
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live upcoming schedules posted by {faculty.name}.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#14532D] border border-emerald-200">
                {openSlotsCount} Open
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold space-y-2">
                <p>{successMsg}</p>
                <Link
                  href="/facultylink/student/requests"
                  className="inline-block text-[#14532D] font-bold underline"
                >
                  View in My Academic Support →
                </Link>
              </div>
            )}

            <form onSubmit={handleRequestSupport} className="space-y-4">
              <div className="space-y-2">
                {slots.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    No upcoming consultation slots posted by {faculty.name} yet.
                  </div>
                ) : (
                  slots.map((slot) => {
                    const isBooked = slot.status === "Booked";
                    const isAlreadyRequested = !isBooked && Boolean(slot.requestedByStudent);
                    const isUnavailable = isBooked || isAlreadyRequested;
                    return (
                      <label
                        key={slot.id}
                        className={`flex items-center justify-between p-3 rounded-xl border transition ${
                          isUnavailable
                            ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-75"
                            : selectedSlotId === slot.id
                            ? "bg-emerald-50/70 border-[#14532D] text-emerald-950 font-semibold cursor-pointer"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="publicSlot"
                            disabled={isUnavailable}
                            checked={!isUnavailable && selectedSlotId === slot.id}
                            onChange={() => setSelectedSlotId(slot.id)}
                            className="text-[#14532D] focus:ring-[#14532D]"
                          />
                          <div>
                            <div className="text-xs font-bold">
                              {formatSlotDateDisplay(slot.slotDate)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${
                            isBooked
                              ? "bg-amber-50 border-amber-200 text-amber-700"
                              : isAlreadyRequested && slot.studentConflictFaculty
                              ? "bg-rose-50 border-rose-200 text-rose-700"
                              : isAlreadyRequested
                              ? "bg-blue-50 border-blue-200 text-blue-700"
                              : "bg-white border-slate-200 text-slate-600"
                          }`}
                        >
                          {isBooked
                            ? slot.bookedReason === "proposed"
                              ? "Reserved"
                              : "Already Confirmed"
                            : isAlreadyRequested && slot.studentConflictFaculty
                            ? `Schedule Conflict · ${slot.studentConflictFaculty}`
                            : isAlreadyRequested
                            ? "Already Requested"
                            : slot.location}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              {openSlotsCount > 0 && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject / Learning Topic
                    </label>
                    <select
                      value={selectedTopic}
                      onChange={(e) => setSelectedTopic(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                    >
                      {(topicOptions.length > 0 ? topicOptions : [faculty.department]).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Topic Explanation / Notes
                    </label>
                    <textarea
                      rows={3}
                      required={Boolean(currentUser)}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Briefly describe what you need help with..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting || openSlotsCount === 0}
                className="cursor-pointer w-full py-3 px-4 rounded-xl bg-[#14532D] hover:bg-[#0d381e] text-white text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {!currentUser
                  ? "Sign In as Student to Request Support"
                  : submitting
                  ? "Submitting..."
                  : "Request Academic Support"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
