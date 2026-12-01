"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Faculty } from "@/lib/facultyData";
import {
  subscribeDemoUser,
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
} from "@/lib/authDemo";

interface FacultyProfileSupportRequestProps {
  faculty: Faculty;
}

export default function FacultyProfileSupportRequest({ faculty }: FacultyProfileSupportRequestProps) {
  const router = useRouter();

  // Find first open slot by default
  const defaultSlot = faculty.consultationSlots.find((s) => s.status === "open");
  const [selectedSlotId, setSelectedSlotId] = useState<string>(defaultSlot ? defaultSlot.id : "");
  
  // Cached, referentially stable snapshot to prevent infinite re-render loops
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [consultationTopic, setConsultationTopic] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSlot = faculty.consultationSlots.find((s) => s.id === selectedSlotId);

  const handleRequestSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;

    if (!currentUser) {
      // Guest user: Redirect to login while preserving faculty and slot
      const targetUrl = `/facultylink/login?facultyId=${encodeURIComponent(
        faculty.id
      )}&slotId=${encodeURIComponent(selectedSlot.id)}`;
      router.push(targetUrl);
    } else {
      // Logged-in simulated user: Confirm request
      setIsSubmitting(true);
      setTimeout(() => {
        setIsSubmitting(false);
        setBookingSuccess(true);
      }, 600);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-[#14532D]">
            Available Consultation Slots
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a verified office or virtual consultation schedule.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#14532D] border border-emerald-200">
          {faculty.consultationSlots.filter((s) => s.status === "open").length} Slots Open
        </span>
      </div>

      {bookingSuccess ? (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center animate-in fade-in">
          <div className="w-12 h-12 rounded-full bg-[#14532D] text-white flex items-center justify-center mx-auto mb-3 text-xl font-bold shadow-sm">
            ✓
          </div>
          <h3 className="text-lg font-bold text-[#14532D] mb-1">
            Academic Support Requested!
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto mb-4">
            Your consultation request with <strong className="text-slate-800">{faculty.name}</strong> for{" "}
            <strong>{selectedSlot?.day}, {selectedSlot?.date} ({selectedSlot?.time})</strong> has been registered in the simulated demo system.
          </p>
          <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs text-slate-700 max-w-sm mx-auto mb-4 text-left">
            <p><strong>Student:</strong> {currentUser?.name} ({currentUser?.idNumber})</p>
            <p><strong>Type:</strong> {selectedSlot?.type}</p>
            {consultationTopic && <p><strong>Agenda:</strong> {consultationTopic}</p>}
          </div>
          <button
            type="button"
            onClick={() => setBookingSuccess(false)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#14532D] bg-white border border-emerald-300 hover:bg-emerald-100 transition-colors"
          >
            Schedule Another Slot
          </button>
        </div>
      ) : (
        <form onSubmit={handleRequestSupport} className="space-y-6">
          {/* Slots List */}
          <div className="space-y-3">
            {faculty.consultationSlots.map((slot) => {
              const isSelected = selectedSlotId === slot.id;
              const isOpen = slot.status === "open";

              return (
                <div
                  key={slot.id}
                  onClick={() => isOpen && setSelectedSlotId(slot.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !isOpen
                      ? "opacity-60 bg-slate-50 border-slate-200 cursor-not-allowed"
                      : isSelected
                      ? "border-[#14532D] bg-emerald-50/50 ring-2 ring-[#14532D]/20 shadow-sm"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0 ${
                        isSelected
                          ? "border-[#14532D] bg-[#14532D]"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-800">
                          {slot.day}, {slot.date}
                        </span>
                        <span className="text-xs text-[#14532D] font-semibold bg-white px-2 py-0.5 rounded border border-slate-200">
                          {slot.time}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {slot.type} {slot.roomNumber && `• Office ${slot.roomNumber}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isOpen
                          ? "bg-emerald-100 text-[#14532D]"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {isOpen ? "Open Slot" : "Reserved"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Agenda Topic (If user is logged in) */}
          {currentUser && (
            <div>
              <label htmlFor="agenda-input" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Consultation Agenda / Academic Assistance Needed
              </label>
              <textarea
                id="agenda-input"
                rows={2}
                value={consultationTopic}
                onChange={(e) => setConsultationTopic(e.target.value)}
                placeholder="Briefly state your subject questions, thesis inquiry, or learning assistance needs..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#14532D]"
              />
            </div>
          )}

          {/* Guest Advisory Note */}
          {!currentUser && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2.5">
              <span className="text-amber-600 font-bold text-sm mt-0.5">ℹ</span>
              <div>
                <strong className="block font-semibold">Guest Notice:</strong>
                Selecting &quot;Request Academic Support&quot; will direct you to sign in with your student credentials to verify and confirm your consultation appointment.
              </div>
            </div>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={!selectedSlot || selectedSlot.status !== "open" || isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-white bg-[#14532D] hover:bg-[#166534] active:bg-[#0f3d21] disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#D4A72C] focus:ring-offset-2"
          >
            {isSubmitting ? (
              <span>Registering Consultation...</span>
            ) : (
              <>
                <span>Request Academic Support</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
