"use client";

import { useEffect, useState } from "react";
import type { PublicDbUser } from "@/app/api/users/route";
import type { DbFacultySlot } from "@/app/api/consultations/slots/route";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function FacultyMetricsRibbon() {
  const [mentorsCount, setMentorsCount] = useState<number | null>(null);
  const [openSlotsCount, setOpenSlotsCount] = useState<number | null>(null);
  const [subjectsCount, setSubjectsCount] = useState<number | null>(null);
  const [completedCount, setCompletedCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadMetrics() {
      try {
        const [usersRes, slotsRes, reqsRes] = await Promise.all([
          fetch("/api/users", { cache: "no-store" }),
          fetch("/api/consultations/slots", { cache: "no-store" }),
          fetch("/api/consultations/requests", { cache: "no-store" }),
        ]);

        if (!active) return;

        if (usersRes.ok) {
          const uData = await usersRes.json();
          if (uData.success && Array.isArray(uData.users)) {
            const approvedFaculty = (uData.users as PublicDbUser[]).filter(
              (u) =>
                u.role === "faculty" &&
                u.status === "Active" &&
                u.isVerified &&
                u.isApproved &&
                u.isPublic
            );
            setMentorsCount(approvedFaculty.length);

            const uniqueSubjects = new Set<string>();
            for (const f of approvedFaculty) {
              if (f.subjects) {
                for (const s of f.subjects.split(",")) {
                  const trimmed = s.trim();
                  if (trimmed) uniqueSubjects.add(trimmed.toLowerCase());
                }
              }
            }
            setSubjectsCount(uniqueSubjects.size);
          }
        }

        if (slotsRes.ok) {
          const sData = await slotsRes.json();
          if (sData.success && Array.isArray(sData.slots)) {
            const open = (sData.slots as DbFacultySlot[]).filter(
              (s) => s.status === "Available"
            ).length;
            setOpenSlotsCount(open);
          }
        }

        if (reqsRes.ok) {
          const rData = await reqsRes.json();
          if (rData.success && Array.isArray(rData.requests)) {
            const completed = (rData.requests as DbConsultationRequest[]).filter(
              (r) => r.status === "Completed"
            ).length;
            setCompletedCount(completed);
          }
        }
      } catch {
        // ignore transient network errors
      }
    }

    void loadMetrics();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-white border-b border-slate-200 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="p-4">
            <span className="block text-3xl sm:text-4xl font-black text-[#52642D]">
              {mentorsCount === null ? "—" : mentorsCount}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider mt-1 block">
              Faculty Mentors
            </span>
          </div>
          <div className="p-4 border-l border-slate-200">
            <span className="block text-3xl sm:text-4xl font-black text-[#667B3A]">
              {openSlotsCount === null ? "—" : openSlotsCount}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider mt-1 block">
              Open Upcoming Slots
            </span>
          </div>
          <div className="p-4 border-l border-slate-200">
            <span className="block text-3xl sm:text-4xl font-black text-[#52642D]">
              {subjectsCount === null ? "—" : subjectsCount}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider mt-1 block">
              Specialized Subjects
            </span>
          </div>
          <div className="p-4 border-l border-slate-200">
            <span className="block text-3xl sm:text-4xl font-black text-[#7C9448]">
              {completedCount === null ? "—" : completedCount}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider mt-1 block">
              Completed Sessions
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
