"use client";

import Link from "next/link";
import FacultyCard from "./FacultyCard";
import { useLiveUsers, dbUserToFacultyProfile } from "@/lib/useLiveUsers";

export default function FeaturedFacultySection() {
  const { dbUsers } = useLiveUsers();

  const approvedFaculty = dbUsers
    .filter(
      (u) =>
        u.role === "faculty" &&
        u.status === "Active" &&
        u.isVerified &&
        u.isApproved &&
        u.isPublic
    )
    .map(dbUserToFacultyProfile);

  const featured = approvedFaculty.slice(0, 3);

  return (
    <section className="py-16 sm:py-24 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4A72C] block mb-2">
              Faculty Mentors
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14532D]">
              Featured Faculty Mentors
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Connect with approved CHMSU faculty members available for consultations.
            </p>
          </div>
          <Link
            href="/facultylink/faculty"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#14532D] hover:text-[#166534] underline underline-offset-4"
          >
            <span>
              View Full Directory ({approvedFaculty.length} Mentor
              {approvedFaculty.length === 1 ? "" : "s"})
            </span>
            <span>→</span>
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-500">
            Approved faculty profiles will appear here once reviewed by an administrator.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {featured.map((faculty) => (
              <FacultyCard key={faculty.id} faculty={faculty} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
