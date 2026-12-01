import React from "react";
import Link from "next/link";
import { Faculty } from "@/lib/facultyData";

interface FacultyCardProps {
  faculty: Faculty;
}

export default function FacultyCard({ faculty }: FacultyCardProps) {
  const nextOpenSlot = faculty.consultationSlots.find((s) => s.status === "open");

  const getAvailabilityBadgeStyle = (status: Faculty["availability"]["status"]) => {
    switch (status) {
      case "Available Today":
        return "bg-emerald-100 text-[#14532D] border-emerald-300";
      case "Available This Week":
        return "bg-teal-50 text-teal-800 border-teal-200";
      default:
        return "bg-amber-50 text-amber-800 border-amber-200";
    }
  };

  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group">
      {/* Top Gold Accent Bar */}
      <div className="h-1.5 w-full bg-[#D4A72C] group-hover:bg-[#14532D] transition-colors" />

      <div className="p-6 flex flex-col flex-1">
        {/* Header with Avatar & Availability Status */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-[#14532D] text-white font-extrabold text-base flex items-center justify-center border-2 border-[#D4A72C] shadow-sm flex-shrink-0">
              {faculty.avatarInitials}
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-[#14532D] group-hover:text-[#166534] transition-colors leading-tight">
                {faculty.name}
              </h3>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {faculty.title}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {faculty.department}
              </p>
            </div>
          </div>
        </div>

        {/* Status Badge & Rating */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border tracking-wide ${getAvailabilityBadgeStyle(
              faculty.availability.status
            )}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {faculty.availability.status}
          </span>

          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span className="text-[#D4A72C] font-bold">★ {faculty.rating.toFixed(1)}</span>
            <span className="text-slate-300">•</span>
            <span>{faculty.totalConsultations} Consults</span>
          </div>
        </div>

        {/* Short Bio snippet */}
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
          {faculty.bio}
        </p>

        {/* Subjects Handled */}
        <div className="mb-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
            Key Subjects
          </span>
          <div className="flex flex-wrap gap-1.5">
            {faculty.subjects.slice(0, 3).map((subj, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200"
              >
                {subj}
              </span>
            ))}
            {faculty.subjects.length > 3 && (
              <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold text-[#14532D] bg-emerald-50">
                +{faculty.subjects.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Next Slot Preview */}
        <div className="mt-auto pt-3 mb-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span className="text-[11px] font-medium text-slate-400">Next Slot:</span>
          {nextOpenSlot ? (
            <span className="font-semibold text-[#14532D] bg-emerald-50/80 px-2 py-0.5 rounded border border-emerald-100">
              {nextOpenSlot.day}, {nextOpenSlot.time.split("–")[0].trim()}
            </span>
          ) : (
            <span className="text-slate-400 italic">No open slots</span>
          )}
        </div>

        {/* Action Button */}
        <Link
          href={`/facultylink/faculty/${faculty.id}`}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#14532D] hover:bg-[#166534] active:bg-[#0f3d21] shadow-sm hover:shadow transition-all group-hover:ring-2 group-hover:ring-[#D4A72C]"
        >
          <span>View Profile & Slots</span>
          <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
