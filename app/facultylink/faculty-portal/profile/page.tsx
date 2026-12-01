"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import FacultyPortalShell from "@/components/facultylink/faculty/FacultyPortalShell";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
  saveDemoUser,
} from "@/lib/authDemo";
import type { PublicDbUser } from "@/app/api/users/route";

export default function FacultyProfilePage() {
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const [customDisplayName, setCustomDisplayName] = useState<string | null>(null);
  const displayName = customDisplayName ?? currentUser?.name ?? "Faculty Member";
  const department = currentUser?.department || "Academic Department";
  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "FC";
  const [bio, setBio] = useState("");
  const [subjectsTaught, setSubjectsTaught] = useState("");
  const [expertise, setExpertise] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [showInDirectory, setShowInDirectory] = useState(true);
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Hydrate saved profile fields from MySQL on load / refresh
  useEffect(() => {
    if (!currentUser?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/users", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.users)) {
          const me = (data.users as PublicDbUser[]).find(
            (u) => u.id === currentUser.id || u.email.toLowerCase() === currentUser.email.toLowerCase()
          );
          if (me) {
            setCustomDisplayName(me.name);
            if (me.bio !== undefined) setBio(me.bio);
            if (me.subjects !== undefined) setSubjectsTaught(me.subjects);
            if (me.expertise !== undefined) setExpertise(me.expertise);
            if (me.qualifications !== undefined) setQualifications(me.qualifications);
            setShowInDirectory(me.isPublic);
            setIsApproved(me.isApproved);
          }
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.email]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser) {
      try {
        await fetch("/api/users/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: currentUser.id,
            email: currentUser.email,
            name: displayName.trim(),
            department,
            bio,
            subjects: subjectsTaught,
            expertise,
            qualifications,
            isPublic: showInDirectory,
          }),
        });
        saveDemoUser({ ...currentUser, name: displayName.trim() });
      } catch {
        // ignore
      }
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  const parsedSubjects = subjectsTaught
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <FacultyPortalShell activeKey="profile" crumbTitle="My Profile">
      <div className="space-y-6">
        {/* Top Header Block matching Figma Screenshot 1 */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase mb-1">
            MY PROFILE
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Manage your public academic profile
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Keep student-facing information clear, relevant, and appropriate for public display.
          </p>
        </div>

        {/* Two-Column Layout matching Screenshot 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Profile Edit Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-7 border border-gray-200 shadow-2xs space-y-5">
            {saveSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-700 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Profile updated successfully! Live preview has been refreshed.</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Display name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setCustomDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Academic biography
                </label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] resize-none leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Subjects taught (comma separated)
                </label>
                <input
                  type="text"
                  value={subjectsTaught}
                  onChange={(e) => setSubjectsTaught(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Areas of expertise (comma separated)
                </label>
                <input
                  type="text"
                  value={expertise}
                  onChange={(e) => setExpertise(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Approved qualification summaries
                </label>
                <input
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="showInDir"
                  checked={showInDirectory}
                  onChange={(e) => setShowInDirectory(e.target.checked)}
                  className="w-4 h-4 text-[#14532D] rounded border-gray-300 focus:ring-[#14532D]"
                />
                <label
                  htmlFor="showInDir"
                  className="text-xs text-gray-700 font-medium cursor-pointer"
                >
                  Show this profile in the public demo directory
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0d381e] text-white text-xs font-bold hover:bg-[#14532D] shadow-2xs transition"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Public Preview Card matching Screenshot 1 */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-gray-200 shadow-2xs">
            <div className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase mb-6">
              PUBLIC PREVIEW
            </div>

            <div className="text-center py-4 space-y-3">
              {/* Dark Green Square Avatar */}
              <div className="w-16 h-16 rounded-2xl bg-[#0d381e] text-white font-bold text-xl mx-auto flex items-center justify-center shadow-2xs">
                {initials}
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {displayName || "Faculty Member"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {department}
                </p>
              </div>

              <div>
                <span
                  className={`inline-block text-[11px] font-semibold px-3 py-1 rounded-full border ${
                    isApproved === false
                      ? "text-amber-800 bg-amber-50 border-amber-200"
                      : "text-emerald-800 bg-emerald-50 border-emerald-200"
                  }`}
                >
                  {isApproved === false ? "Review status: Needs review" : "Review status: Reviewed"}
                </span>
              </div>

              <p className="text-xs text-gray-600 max-w-sm mx-auto leading-relaxed pt-2">
                {bio || "An educator focused on practical software development..."}
              </p>

              {/* Subject Badges */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                {parsedSubjects.map((sub, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-medium"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </FacultyPortalShell>
  );
}
