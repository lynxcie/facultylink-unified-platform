"use client";

import { useState, useMemo } from "react";
import FacultyCard from "./FacultyCard";
import {
  FACULTY_DATA,
  SUBJECT_FILTER_OPTIONS,
  AVAILABILITY_FILTER_OPTIONS,
  searchFaculty,
} from "@/lib/facultyData";
import { useLiveUsers, dbUserToFacultyProfile } from "@/lib/useLiveUsers";

interface FacultyDirectoryViewProps {
  initialSubject?: string;
}

export default function FacultyDirectoryView({ initialSubject }: FacultyDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(initialSubject || "All Subjects");
  const [selectedAvailability, setSelectedAvailability] = useState("All Availabilities");

  const { dbUsers } = useLiveUsers();

  // Live MySQL approved & public faculty directory
  const filteredFaculty = useMemo(() => {
    return dbUsers
      .filter(
        (u) =>
          u.role === "faculty" &&
          u.status === "Active" &&
          u.isVerified &&
          u.isApproved &&
          u.isPublic
      )
      .map(dbUserToFacultyProfile)
      .filter((fac) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          fac.name.toLowerCase().includes(q) ||
          fac.department.toLowerCase().includes(q) ||
          fac.subjects.some((s) => s.toLowerCase().includes(q));
        const matchesSubject =
          selectedSubject === "All Subjects" ||
          fac.subjects.some((s) => s.toLowerCase() === selectedSubject.toLowerCase());
        return matchesQuery && matchesSubject;
      });
  }, [dbUsers, searchQuery, selectedSubject]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedSubject !== "All Subjects" ||
    selectedAvailability !== "All Availabilities";

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedSubject("All Subjects");
    setSelectedAvailability("All Availabilities");
  };

  return (
    <div className="space-y-8">
      {/* Search & Filter Control Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Text Search Input */}
          <div className="md:col-span-5 relative">
            <label htmlFor="search-input" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Search Faculty
            </label>
            <div className="relative">
              <input
                id="search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, subject, or expertise..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#556830] focus:border-transparent transition-all"
              />
              <svg
                className="w-5 h-5 text-slate-400 absolute left-3 top-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 w-5 h-5 rounded-full flex items-center justify-center"
                  aria-label="Clear search input"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Subject Dropdown Filter */}
          <div className="md:col-span-4">
            <label htmlFor="subject-select" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Subject Area
            </label>
            <select
              id="subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] focus:border-transparent transition-all"
            >
              {SUBJECT_FILTER_OPTIONS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Availability Filter */}
          <div className="md:col-span-3">
            <label htmlFor="availability-select" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Availability
            </label>
            <select
              id="availability-select"
              value={selectedAvailability}
              onChange={(e) => setSelectedAvailability(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#556830] focus:border-transparent transition-all"
            >
              {AVAILABILITY_FILTER_OPTIONS.map((avail) => (
                <option key={avail} value={avail}>
                  {avail}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results Counter & Active Filter Pills */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 font-medium">
            <span>Showing:</span>
            <span className="font-bold text-[#556830] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {filteredFaculty.length} of {FACULTY_DATA.length} Faculty Mentors
            </span>
            {hasActiveFilters && (
              <span className="text-slate-400 italic">• Filtered view</span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>Reset All Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Faculty Cards Grid OR Empty State */}
      {filteredFaculty.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredFaculty.map((faculty) => (
            <FacultyCard key={faculty.id} faculty={faculty} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 mb-2">
            No Faculty Members Found
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            We couldn’t find any faculty members matching your current search query or filter combination. Try adjusting your keywords or clearing the filters.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#556830] hover:bg-[#667B3A] shadow-sm transition-colors"
          >
            <span>Clear Filters & Show All</span>
          </button>
        </div>
      )}
    </div>
  );
}
