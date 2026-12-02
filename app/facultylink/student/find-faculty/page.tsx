"use client";

import React, { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import StudentPortalShell from "@/components/facultylink/student/StudentPortalShell";
import type { FacultyProfile } from "@/lib/facultyData";
import { useLiveUsers, dbUserToFacultyProfile } from "@/lib/useLiveUsers";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import { formatSlotDateDisplay, formatTime12h } from "@/lib/bookingTime";
import type { DbFacultySlot } from "@/app/api/consultations/slots/route";

export default function FindFacultyStudentPage() {
  const { dbUsers } = useLiveUsers();
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );
  const currentUserId = currentUser?.id;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All subjects");
  const [selectedAvailability, setSelectedAvailability] =
    useState("Any availability");
  const [allLiveSlots, setAllLiveSlots] = useState<DbFacultySlot[]>([]);
  const [weekEndStr, setWeekEndStr] = useState("");
  const [activeFacultyModal, setActiveFacultyModal] =
    useState<FacultyProfile | null>(null);
  const [modalMode, setModalMode] = useState<"profile" | "request">("request");
  const [liveFacultySlots, setLiveFacultySlots] = useState<DbFacultySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Consultation request form state inside modal
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [requestTopic, setRequestTopic] = useState("");
  const [requestNotes, setRequestNotes] = useState("");
  const [requestError, setRequestError] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [requestSuccessMessage, setRequestSuccessMessage] = useState("");

  const loadAllLiveSlots = useCallback(async () => {
    try {
      const studentQuery = currentUserId
        ? `?studentId=${encodeURIComponent(currentUserId)}`
        : "";
      const res = await fetch(`/api/consultations/slots${studentQuery}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.slots)) {
          setAllLiveSlots(data.slots as DbFacultySlot[]);
        }
      }
    } catch {
      // ignore transient errors
    }
  }, [currentUserId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      setWeekEndStr(`${y}-${m}-${day}`);
      void loadAllLiveSlots();
    }, 0);
    const onFocus = () => {
      void loadAllLiveSlots();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadAllLiveSlots]);

  const openSlotsByFaculty = useMemo(() => {
    const map = new Map<string, DbFacultySlot[]>();
    allLiveSlots.forEach((s) => {
      if (s.status === "Available" && !s.requestedByStudent) {
        const existing = map.get(s.facultyId) || [];
        existing.push(s);
        map.set(s.facultyId, existing);
      }
    });
    return map;
  }, [allLiveSlots]);

  const allFaculty = useMemo(() => {
    return dbUsers
      .filter(
        (u) =>
          u.role === "faculty" &&
          u.status === "Active" &&
          u.isVerified &&
          u.isApproved &&
          u.isPublic
      )
      .map(dbUserToFacultyProfile);
  }, [dbUsers]);

  const subjectsList = useMemo(() => {
    const subs = new Set<string>();
    allFaculty.forEach((fac) => {
      fac.subjects.forEach((s) => {
        if (s.trim()) subs.add(s.trim());
      });
    });
    return ["All subjects", ...Array.from(subs).sort()];
  }, [allFaculty]);

  const filteredFaculty = useMemo(() => {
    return allFaculty.filter((fac) => {
      // Search match
      const query = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !query ||
        fac.name.toLowerCase().includes(query) ||
        fac.department.toLowerCase().includes(query) ||
        fac.subjects.some((s) => s.toLowerCase().includes(query)) ||
        fac.expertise.some((e) => e.toLowerCase().includes(query));

      // Subject filter match
      const matchesSubject =
        selectedSubject === "All subjects" ||
        fac.subjects.includes(selectedSubject);

      // Live MySQL availability filter match
      const facOpenSlots = openSlotsByFaculty.get(fac.id) || [];
      let matchesAvailability = true;
      if (selectedAvailability === "Available this week") {
        matchesAvailability = facOpenSlots.some(
          (s) => !weekEndStr || s.slotDate <= weekEndStr
        );
      } else if (selectedAvailability === "Open consultation hours") {
        matchesAvailability = facOpenSlots.length > 0;
      }

      return matchesSearch && matchesSubject && matchesAvailability;
    });
  }, [allFaculty, searchTerm, selectedSubject, selectedAvailability, openSlotsByFaculty, weekEndStr]);

  const handleClearFilters = () => {
    setSearchTerm("");
    setSelectedSubject("All subjects");
    setSelectedAvailability("Any availability");
  };

  const loadSlotsForFaculty = async (facultyId: string) => {
    setLoadingSlots(true);
    setLiveFacultySlots([]);
    try {
      const studentQuery = currentUser?.id
        ? `&studentId=${encodeURIComponent(currentUser.id)}`
        : "";
      const res = await fetch(
        `/api/consultations/slots?facultyId=${encodeURIComponent(facultyId)}${studentQuery}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.slots)) {
          const loaded = data.slots as DbFacultySlot[];
          setLiveFacultySlots(loaded);
          const firstOpenIdx = loaded.findIndex(
            (s) => s.status === "Available" && !s.requestedByStudent
          );
          setSelectedSlotIndex(firstOpenIdx >= 0 ? firstOpenIdx : -1);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleOpenProfileModal = (faculty: FacultyProfile) => {
    setActiveFacultyModal(faculty);
    setModalMode("profile");
    setRequestError("");
    setRequestSuccessMessage("");
    void loadSlotsForFaculty(faculty.id);
  };

  const getFacultyTopicOptions = (faculty: FacultyProfile): string[] => {
    const combined = [...faculty.subjects, ...faculty.expertise]
      .map((item) => item.trim())
      .filter(Boolean);
    return Array.from(new Set(combined));
  };

  const handleOpenRequestModal = (faculty: FacultyProfile) => {
    const topicOptions = getFacultyTopicOptions(faculty);
    setActiveFacultyModal(faculty);
    setModalMode("request");
    setSelectedSlotIndex(0);
    setRequestTopic(topicOptions[0] || faculty.department);
    setRequestNotes("");
    setRequestError("");
    setRequestSuccessMessage("");
    void loadSlotsForFaculty(faculty.id);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFacultyModal) return;
    setRequestError("");

    if (!currentUser?.id) {
      setRequestError("Please sign in as a student to submit a consultation request.");
      return;
    }

    const chosenDbSlot = liveFacultySlots[selectedSlotIndex];
    if (liveFacultySlots.length > 0) {
      if (!chosenDbSlot || chosenDbSlot.status === "Booked" || chosenDbSlot.requestedByStudent) {
        setRequestError(
          chosenDbSlot?.studentConflictFaculty
            ? `You already have an active consultation request with ${chosenDbSlot.studentConflictFaculty} at this time. Please choose a different available slot.`
            : chosenDbSlot?.requestedByStudent
            ? "You have already requested this consultation slot. Please choose a different available slot."
            : "This consultation slot is unavailable. Please choose an available slot."
        );
        return;
      }

      setIsBooking(true);
      try {
        const res = await fetch("/api/consultations/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: currentUser.id,
            studentName: currentUser.name,
            studentEmail: currentUser.email,
            facultyId: activeFacultyModal.id,
            facultyName: activeFacultyModal.name,
            department: activeFacultyModal.department,
            slotId: chosenDbSlot.id,
            slotDate: chosenDbSlot.slotDate,
            startTime: chosenDbSlot.startTime,
            endTime: chosenDbSlot.endTime,
            location: chosenDbSlot.location,
            topic: requestTopic.trim() || `${activeFacultyModal.subjects[0]} consultation`,
            description: requestNotes.trim() || "Consultation request from student portal.",
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setRequestError(data.message || "Could not submit consultation request.");
          setIsBooking(false);
          void loadSlotsForFaculty(activeFacultyModal.id);
          void loadAllLiveSlots();
          return;
        }

        setIsBooking(false);
        void loadAllLiveSlots();
        setRequestSuccessMessage(
          `Support request ${data.request.id} submitted for ${data.request.dateDisplay} (${data.request.timeDisplay})! Track it under My Academic Support.`
        );
        setTimeout(() => {
          setActiveFacultyModal(null);
        }, 2000);
        return;
      } catch {
        setRequestError("Could not reach the server. Please try again.");
        setIsBooking(false);
        return;
      }
    }

    // If this is a registered MySQL faculty with no posted upcoming slots, block booking
    const isRealDbFaculty = dbUsers.some((u) => u.id === activeFacultyModal.id);
    if (isRealDbFaculty) {
      setRequestError(
        `${activeFacultyModal.name} has no upcoming consultation slots posted yet. Please check back later.`
      );
      return;
    }

    // Static sample preview profile (not backed by a registered faculty account in MySQL)
    setRequestError(
      `${activeFacultyModal.name} is a sample directory profile and cannot receive live consultation requests. Please choose an approved registered faculty member.`
    );
  };

  return (
    <StudentPortalShell activeKey="find-faculty" crumbTitle="Find Faculty">
      <div className="space-y-8">
        {/* Top Header Block */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            FIND FACULTY
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Discover the right academic support
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Search approved profiles, review expertise, and select an open consultation time.
          </p>
        </div>

        {/* Directory Sub-heading */}
        <div className="pt-2">
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-0.5">
            PUBLIC FACULTY DIRECTORY
          </div>
          <h2 className="text-2xl font-bold text-gray-900">
            Find expertise that fits your learning need
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Browse approved faculty profiles by name, subject, expertise, and consultation availability.
          </p>
        </div>

        {/* Filter Card matching Figma */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            {/* Search Input (5 cols) */}
            <div className="md:col-span-5">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, subject, or expertise"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#556830] focus:bg-white transition"
                />
              </div>
            </div>

            {/* Subject Dropdown (3 cols) */}
            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#556830] focus:bg-white transition"
              >
                {subjectsList.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            {/* Availability Dropdown (3 cols) */}
            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                Availability
              </label>
              <select
                value={selectedAvailability}
                onChange={(e) => setSelectedAvailability(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#556830] focus:bg-white transition"
              >
                <option value="Any availability">Any availability</option>
                <option value="Available this week">Available this week</option>
                <option value="Open consultation hours">Open consultation hours</option>
              </select>
            </div>

            {/* Clear Filters (1 col) */}
            <div className="md:col-span-1 flex items-center justify-center pb-2.5">
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-[#556830] hover:underline whitespace-nowrap"
              >
                Clear filters
              </button>
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-gray-500 px-1">
          <span>
            Showing <strong className="text-gray-800">{filteredFaculty.length}</strong> faculty profiles
          </span>
          {(searchTerm || selectedSubject !== "All subjects" || selectedAvailability !== "Any availability") && (
            <span className="text-[#556830] font-medium">Filters active</span>
          )}
        </div>

        {/* Faculty Cards Grid matching Figma */}
        {filteredFaculty.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#556830] mx-auto flex items-center justify-center mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-gray-800">No faculty members found</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              No faculty matched your current search filters. Try clearing or broadening your criteria.
            </p>
            <button
              onClick={handleClearFilters}
              className="mt-4 px-4 py-2 bg-[#52642D] text-white text-xs font-semibold rounded-xl hover:bg-[#556830] transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFaculty.map((faculty) => {
              const openCount = (openSlotsByFaculty.get(faculty.id) || []).length;
              return (
              <div
                key={faculty.id}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between hover:shadow-md transition duration-200"
              >
                <div>
                  {/* Avatar and Header */}
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-base shadow-xs flex-shrink-0">
                        {faculty.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base text-gray-900 leading-snug">
                          {faculty.name}
                        </h3>
                        <p className="text-xs text-gray-500 font-medium">
                          {faculty.department}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        openCount > 0
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-gray-50 text-gray-500 border-gray-200"
                      }`}
                    >
                      {openCount > 0 ? `${openCount} Open` : "No Open Slots"}
                    </span>
                  </div>

                  {/* Subject Badges */}
                  <div className="flex flex-wrap gap-1.5 mb-3.5">
                    {faculty.subjects.map((subj) => (
                      <span
                        key={subj}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100"
                      >
                        {subj}
                      </span>
                    ))}
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-gray-600 line-clamp-3 mb-4 leading-relaxed">
                    {faculty.bio}
                  </p>

                  {/* Expertise */}
                  <div className="border-t border-gray-100 pt-3 mb-4">
                    <span className="block text-[11px] font-bold text-gray-700 uppercase tracking-wide mb-1">
                      Expertise
                    </span>
                    <p className="text-xs text-gray-600">
                      {faculty.expertise.join(" · ")}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                  <button
                    onClick={() => handleOpenRequestModal(faculty)}
                    className="flex-1 py-2.5 px-3 bg-[#52642D] text-white rounded-xl text-xs font-semibold hover:bg-[#556830] shadow-xs transition text-center"
                  >
                    Request Support
                  </button>
                  <button
                    onClick={() => handleOpenProfileModal(faculty)}
                    className="py-2.5 px-3 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 transition"
                  >
                    View Profile
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Faculty Profile & Academic Support Request Modal */}
      {activeFacultyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-start justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-base shadow-xs">
                  {activeFacultyModal.avatarInitials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 leading-tight">
                    {activeFacultyModal.name}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    {activeFacultyModal.title} · {activeFacultyModal.department}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveFacultyModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close modal"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {modalMode === "profile" ? (
              <div className="py-4 space-y-5">
                {/* Contact & Office Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Institutional Email
                    </span>
                    <strong className="text-gray-800">{activeFacultyModal.email}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Office Location
                    </span>
                    <strong className="text-gray-800">{activeFacultyModal.officeLocation}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      College / Department
                    </span>
                    <strong className="text-gray-800">{activeFacultyModal.department}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Availability Status
                    </span>
                    <strong className="text-emerald-700">{activeFacultyModal.availability.status}</strong>
                  </div>
                </div>

                {/* Biography */}
                <div>
                  <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Academic Biography
                  </h4>
                  <p className="text-xs text-gray-700 leading-relaxed">
                    {activeFacultyModal.bio}
                  </p>
                </div>

                {/* Qualifications */}
                <div>
                  <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Qualifications
                  </h4>
                  <ul className="list-disc list-inside text-xs text-gray-700 space-y-1">
                    {activeFacultyModal.qualifications.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>

                {/* Subjects & Expertise */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Subjects Taught
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeFacultyModal.subjects.map((sub, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-medium border border-emerald-100"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Areas of Expertise
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeFacultyModal.expertise.map((exp, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-medium"
                        >
                          {exp}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Consultation Hours Overview */}
                <div>
                  <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Upcoming Consultation Schedule
                  </h4>
                  <div className="space-y-1.5">
                    {loadingSlots ? (
                      <p className="text-xs text-gray-400 italic">Loading posted slots...</p>
                    ) : liveFacultySlots.length > 0 ? (
                      liveFacultySlots.map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-gray-50 border border-gray-100"
                        >
                          <span className="font-semibold text-gray-800">
                            {formatSlotDateDisplay(slot.slotDate)} · {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              slot.status === "Booked"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {slot.status === "Booked" ? "Booked" : slot.location}
                          </span>
                        </div>
                      ))
                    ) : activeFacultyModal.consultationSlots.length > 0 ? (
                      activeFacultyModal.consultationSlots.map((slot, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-gray-50 border border-gray-100"
                        >
                          <span className="font-semibold text-gray-800">
                            {slot.day} · {slot.time}
                          </span>
                          <span className="text-[11px] text-gray-500">{slot.type}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-500 italic">
                        No upcoming consultation slots posted by this faculty member yet.
                      </p>
                    )}
                  </div>
                </div>

                {/* Profile Modal Footer */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveFacultyModal(null)}
                    className="px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenRequestModal(activeFacultyModal)}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-[#52642D] hover:bg-[#556830] rounded-xl shadow-xs transition"
                  >
                    Request Support →
                  </button>
                </div>
              </div>
            ) : requestSuccessMessage ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="text-base font-bold text-gray-900">Request Submitted</h4>
                <p className="text-xs text-emerald-800 max-w-sm mx-auto">{requestSuccessMessage}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitRequest} className="py-4 space-y-4">
                {requestError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {requestError}
                  </div>
                )}

                {/* Available Consultation Slots */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                    Select Consultation Slot
                  </label>
                  <div className="space-y-2">
                    {loadingSlots ? (
                      <p className="text-xs text-gray-400 italic py-2">
                        Loading upcoming slots from {activeFacultyModal.name}...
                      </p>
                    ) : liveFacultySlots.length > 0 ? (
                      liveFacultySlots.map((slot, idx) => {
                        const isBooked = slot.status === "Booked";
                        const isAlreadyRequested = !isBooked && Boolean(slot.requestedByStudent);
                        const isUnavailable = isBooked || isAlreadyRequested;
                        return (
                          <label
                            key={slot.id}
                            className={`flex items-center justify-between p-3 rounded-xl border transition ${
                              isUnavailable
                                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-75"
                                : selectedSlotIndex === idx
                                ? "bg-emerald-50/70 border-emerald-600 text-emerald-950 font-semibold cursor-pointer"
                                : "border-gray-200 hover:bg-gray-50 text-gray-700 cursor-pointer"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="radio"
                                name="slotIndex"
                                disabled={isUnavailable}
                                checked={!isUnavailable && selectedSlotIndex === idx}
                                onChange={() => setSelectedSlotIndex(idx)}
                                className="text-[#556830] focus:ring-[#556830]"
                              />
                              <div>
                                <span className="text-xs font-bold">
                                  {formatSlotDateDisplay(slot.slotDate)}
                                </span>
                                <span className="text-xs text-gray-500 ml-2">
                                  ({formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)})
                                </span>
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
                                  : "bg-white border-gray-200 text-gray-600"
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
                    ) : activeFacultyModal.consultationSlots.length > 0 ? (
                      activeFacultyModal.consultationSlots.map((slot, idx) => (
                        <label
                          key={idx}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                            selectedSlotIndex === idx
                              ? "bg-emerald-50/70 border-emerald-600 text-emerald-950 font-semibold"
                              : "border-gray-200 hover:bg-gray-50 text-gray-700"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="slotIndex"
                              checked={selectedSlotIndex === idx}
                              onChange={() => setSelectedSlotIndex(idx)}
                              className="text-[#556830] focus:ring-[#556830]"
                            />
                            <div>
                              <span className="text-xs font-bold">{slot.day}</span>
                              <span className="text-xs text-gray-500 ml-2">({slot.time})</span>
                            </div>
                          </div>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600 font-medium">
                            {slot.type} · {slot.roomNumber || activeFacultyModal.officeLocation}
                          </span>
                        </label>
                      ))
                    ) : (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                        <strong>No upcoming slots available.</strong> {activeFacultyModal.name} has not posted any upcoming consultation times yet.
                      </div>
                    )}
                  </div>
                </div>

                {/* Subject / Learning Topic Dropdown (limited to this faculty's subjects & expertise) */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Subject / Learning Topic <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={requestTopic}
                    onChange={(e) => setRequestTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-xs sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#556830]"
                  >
                    {getFacultyTopicOptions(activeFacultyModal).map((topicOption) => (
                      <option key={topicOption} value={topicOption}>
                        {topicOption}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Only subjects and areas of expertise taught by {activeFacultyModal.name} are listed.
                  </p>
                </div>

                {/* Explanation / Additional Notes */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Topic Explanation / Additional Notes <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={requestNotes}
                    onChange={(e) => setRequestNotes(e.target.value)}
                    placeholder="Briefly explain what you need help with or would like to clarify on this subject..."
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#556830] focus:bg-white"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveFacultyModal(null)}
                    className="px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isBooking ||
                      loadingSlots ||
                      (liveFacultySlots.length > 0 &&
                        !liveFacultySlots.some(
                          (s) => s.status === "Available" && !s.requestedByStudent
                        )) ||
                      (liveFacultySlots.length === 0 &&
                        activeFacultyModal.consultationSlots.length === 0)
                    }
                    className="px-5 py-2.5 text-xs font-bold text-white bg-[#52642D] hover:bg-[#556830] rounded-xl shadow-xs transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isBooking ? "Submitting..." : "Confirm Academic Support Request"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </StudentPortalShell>
  );
}
