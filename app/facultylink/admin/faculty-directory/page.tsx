"use client";

import React, { useState } from "react";
import AdminPortalShell from "@/components/facultylink/admin/AdminPortalShell";
import { useLiveUsers, toInitials } from "@/lib/useLiveUsers";
import type { PublicDbUser } from "@/app/api/users/route";

export default function AdminFacultyDirectoryPage() {
  const { dbUsers, updateFacultyApproval } = useLiveUsers();
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(null);
  const [savingAction, setSavingAction] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Live MySQL faculty accounts (require Admin approval before appearing in Find Faculty)
  const dbFacultyUsers = dbUsers.filter((u) => u.role === "faculty");
  const selectedFaculty: PublicDbUser | null =
    dbFacultyUsers.find((u) => u.id === selectedFacultyId) || null;

  const parseCsvList = (val?: string) =>
    val
      ? val
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const handleApplyAction = async (
    fac: PublicDbUser,
    patch: { isApproved?: boolean; isPublic?: boolean },
    successMessage: string
  ) => {
    setActionNotice(null);
    if ((patch.isPublic || patch.isApproved) && fac.status !== "Active") {
      setActionNotice({
        type: "error",
        text: `Cannot publish ${fac.name}'s profile while the account is deactivated. Activate it in User Management first.`,
      });
      return;
    }
    setSavingAction(true);
    try {
      await updateFacultyApproval(fac.id, patch);
      setActionNotice({ type: "success", text: successMessage });
      setTimeout(() => setActionNotice(null), 4000);
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <AdminPortalShell
      activeKey="faculty-directory"
      crumbTitle="Faculty Directory"
    >
      <div className="space-y-6">
        {/* Top Header Block */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            FACULTY DIRECTORY
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Review faculty profiles
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Inspect each faculty member&apos;s full profile details before approving or changing public directory visibility.
          </p>
        </div>

        {actionNotice && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold ${
              actionNotice.type === "error"
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {actionNotice.text}
          </div>
        )}

        {/* Faculty Review Cards List */}
        {dbFacultyUsers.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-gray-200 text-center text-xs text-gray-500">
            No registered faculty profiles found yet.
          </div>
        ) : (
          <div className="space-y-4">
            {dbFacultyUsers.map((fac) => {
              const isReviewed = fac.isApproved;
              const isPublic = fac.isApproved && fac.isPublic && fac.status === "Active";
              const subjects = parseCsvList(fac.subjects);
              const displaySubjects = subjects.length > 0 ? subjects : [fac.department];

              return (
                <div
                  key={fac.id}
                  className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:shadow-xs transition"
                >
                  {/* Left Side: Clickable Avatar, Name, Badges */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedFacultyId(fac.id)}
                      className="cursor-pointer w-12 h-12 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-sm shadow-2xs flex-shrink-0 hover:bg-[#556830] transition"
                      title="Inspect full faculty profile"
                    >
                      {toInitials(fac.name)}
                    </button>

                    <div className="space-y-2 min-w-0">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedFacultyId(fac.id)}
                          className="cursor-pointer text-sm font-bold text-gray-900 hover:text-[#556830] hover:underline text-left"
                        >
                          {fac.name}
                        </button>
                        <p className="text-xs text-gray-500 truncate">
                          {fac.department} &bull;{" "}
                          <span className="text-gray-400">{fac.email}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Review Status Pill */}
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${
                            isReviewed
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          Review status: {isReviewed ? "Reviewed" : "Needs review"}
                        </span>

                        {/* Visibility Pill */}
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${
                            isPublic
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-gray-100 text-gray-600 border-gray-200"
                          }`}
                        >
                          {isPublic ? "Public" : "Hidden"}
                        </span>

                        {!fac.isVerified && (
                          <span className="text-xs px-2.5 py-0.5 rounded-full font-medium border bg-amber-50 text-amber-800 border-amber-200">
                            Email Unverified
                          </span>
                        )}

                        {fac.status !== "Active" && (
                          <span className="text-xs px-2.5 py-0.5 rounded-full font-medium border bg-red-50 text-red-700 border-red-200">
                            Deactivated
                          </span>
                        )}

                        {/* Subject Badges */}
                        {displaySubjects.map((sub, i) => (
                          <span
                            key={i}
                            className="text-xs px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-medium"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Always inspect profile via pop-up modal before approving/changing */}
                  <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedFacultyId(fac.id)}
                      className="cursor-pointer px-4 py-2 rounded-xl bg-[#52642D] text-white text-xs font-semibold hover:bg-[#556830] transition shadow-2xs"
                    >
                      Review Profile
                    </button>

                    {isReviewed && (
                      <button
                        type="button"
                        onClick={() => setSelectedFacultyId(fac.id)}
                        className={`cursor-pointer px-4 py-2 rounded-xl border text-xs font-semibold transition shadow-2xs ${
                          isPublic
                            ? "border-red-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300"
                            : "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
                        }`}
                      >
                        {isPublic ? "Manage / Hide" : "Manage / Show"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Faculty Profile Review Pop-up Modal */}
      {selectedFaculty && (() => {
        const isReviewed = selectedFaculty.isApproved;
        const isPublic =
          selectedFaculty.isApproved &&
          selectedFaculty.isPublic &&
          selectedFaculty.status === "Active";
        const subjects = parseCsvList(selectedFaculty.subjects);
        const expertise = parseCsvList(selectedFaculty.expertise);
        const qualifications = parseCsvList(selectedFaculty.qualifications);
        const registeredDate = selectedFaculty.createdAt
          ? new Date(selectedFaculty.createdAt).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })
          : "—";

        return (
          <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-gray-200 shadow-2xl overflow-hidden">
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-gray-100 flex items-start justify-between gap-4 bg-gray-50/50">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#52642D] text-white font-extrabold text-lg flex items-center justify-center border-2 border-[#B9CA96] flex-shrink-0">
                    {toInitials(selectedFaculty.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#556830]">
                      Faculty Profile Review
                    </div>
                    <h2 className="text-xl font-extrabold text-gray-900 truncate">
                      {selectedFaculty.name}
                    </h2>
                    <p className="text-xs text-gray-500 truncate">
                      {selectedFaculty.department}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFacultyId(null)}
                  className="cursor-pointer p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
                  aria-label="Close modal"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Status Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                      isReviewed
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    Review Status: {isReviewed ? "Reviewed" : "Needs review"}
                  </span>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                      isPublic
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-gray-100 text-gray-600 border-gray-200"
                    }`}
                  >
                    Directory Visibility: {isPublic ? "Public" : "Hidden"}
                  </span>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                      selectedFaculty.isVerified
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    Email: {selectedFaculty.isVerified ? "Verified" : "Unverified"}
                  </span>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                      selectedFaculty.status === "Active"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    Account: {selectedFaculty.status}
                  </span>
                </div>

                {/* Account Identity Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Institutional ID Number
                    </div>
                    <div className="font-bold text-gray-900 mt-0.5">
                      {selectedFaculty.idNumber || "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Email Address
                    </div>
                    <div className="font-semibold text-gray-900 mt-0.5 break-all">
                      {selectedFaculty.email}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      College / Department
                    </div>
                    <div className="font-semibold text-gray-900 mt-0.5">
                      {selectedFaculty.department}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Registered On
                    </div>
                    <div className="font-semibold text-gray-900 mt-0.5">
                      {registeredDate}
                    </div>
                  </div>
                </div>

                {/* Bio */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Faculty Biography &amp; Mentorship Focus
                  </h4>
                  <p className="text-xs text-gray-700 leading-relaxed bg-white p-3.5 rounded-xl border border-gray-100">
                    {selectedFaculty.bio?.trim()
                      ? selectedFaculty.bio
                      : "No biography provided yet."}
                  </p>
                </div>

                {/* Subjects Taught & Expertise */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                      Subjects / Topics Taught
                    </h4>
                    {subjects.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {subjects.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#556830] border border-emerald-200 text-xs font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">No subjects listed yet.</p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                      Areas of Expertise
                    </h4>
                    {expertise.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {expertise.map((e, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium"
                          >
                            {e}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">No expertise listed yet.</p>
                    )}
                  </div>
                </div>

                {/* Academic Qualifications */}
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Academic Qualifications
                  </h4>
                  {qualifications.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-gray-700">
                      {qualifications.map((q, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8DA654] mt-1.5 flex-shrink-0" />
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-gray-400 italic">
                      No qualifications added yet.
                    </p>
                  )}
                </div>
              </div>

              {/* Modal Footer: Explicit Review & Visibility Actions */}
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedFacultyId(null)}
                  className="cursor-pointer px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition"
                >
                  Close
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {isReviewed ? (
                    <>
                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={() =>
                          void handleApplyAction(
                            selectedFaculty,
                            { isApproved: false },
                            `${selectedFaculty.name} was returned for review and hidden from Find Faculty.`
                          )
                        }
                        className="cursor-pointer px-4 py-2 rounded-xl border border-amber-300 bg-white text-amber-800 text-xs font-semibold hover:bg-amber-50 disabled:opacity-60 transition"
                      >
                        Return for Review
                      </button>

                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={() =>
                          void handleApplyAction(
                            selectedFaculty,
                            isPublic
                              ? { isPublic: false }
                              : { isApproved: true, isPublic: true },
                            isPublic
                              ? `${selectedFaculty.name}'s profile is now hidden from students.`
                              : `${selectedFaculty.name}'s profile is now visible in Find Faculty.`
                          )
                        }
                        className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-60 transition ${
                          isPublic
                            ? "border border-red-200 bg-white text-red-600 hover:bg-red-50"
                            : "bg-[#52642D] text-white hover:bg-[#556830]"
                        }`}
                      >
                        {isPublic ? "Hide Profile" : "Show Profile"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={() =>
                          void handleApplyAction(
                            selectedFaculty,
                            { isApproved: true, isPublic: false },
                            `${selectedFaculty.name} marked as Reviewed (kept hidden for now).`
                          )
                        }
                        className="cursor-pointer px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60 transition"
                      >
                        Mark Reviewed (Keep Hidden)
                      </button>
                      <button
                        type="button"
                        disabled={savingAction}
                        onClick={() =>
                          void handleApplyAction(
                            selectedFaculty,
                            { isApproved: true, isPublic: true },
                            `${selectedFaculty.name} approved and published to Find Faculty!`
                          )
                        }
                        className="cursor-pointer px-4 py-2 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] disabled:opacity-60 transition"
                      >
                        {savingAction ? "Saving..." : "Approve & Show Profile"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </AdminPortalShell>
  );
}
