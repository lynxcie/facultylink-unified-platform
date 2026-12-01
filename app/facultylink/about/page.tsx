import Link from "next/link";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";

export default function FacultyLinkAboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <FacultyLinkHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-14">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[#14532D] transition-colors">
            Mother Dashboard
          </Link>
          <span>/</span>
          <Link href="/facultylink" className="hover:text-[#14532D] transition-colors">
            FacultyLink
          </Link>
          <span>/</span>
          <span className="text-[#14532D] font-bold">About System</span>
        </nav>

        {/* Section Title Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-12 mb-10 overflow-hidden relative">
          <div className="h-1.5 w-full bg-[#D4A72C] absolute top-0 left-0" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-semibold uppercase tracking-wider mb-4">
            <span className="w-2 h-2 rounded-full bg-[#D4A72C]" />
            Academic Support Subsystem Overview
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#14532D] tracking-tight mb-4">
            About FacultyLink
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-3xl">
            FacultyLink is an academic support platform designed to connect university students with faculty members for structured consultations, curriculum guidance, learning resources, and personalized academic assistance.
          </p>
        </div>

        {/* Core Purpose & Problem Statement */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-[#14532D] flex items-center justify-center font-bold text-lg mb-4">
              🎯
            </div>
            <h2 className="text-xl font-bold text-[#14532D] mb-3">
              Purpose & Institutional Scope
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              In modern higher education, timely consultation with professors is vital for academic retention, research quality, and concept mastery. FacultyLink eliminates traditional scheduling bottlenecks by publishing transparent, verified faculty consultation windows across departments.
            </p>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-lg mb-4">
              🤝
            </div>
            <h2 className="text-xl font-bold text-[#14532D] mb-3">
              Student-Faculty Connection
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Students can easily locate faculty by academic subject, review instructional backgrounds, and schedule both in-person office visits and virtual consultation sessions. Faculty receive clear student agendas ahead of meetings to optimize mentoring time.
            </p>
          </div>
        </div>

        {/* Key Functional Pillars */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 mb-10">
          <h2 className="text-2xl font-bold text-[#14532D] mb-6">
            Key Platform Capabilities
          </h2>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#14532D] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                1
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Searchable Faculty Directory
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Filter professors by academic department, subject area, and live availability (such as Available Today or Available This Week) to find the right advisor quickly.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#166534] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                2
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Verified Consultation Slot Booking
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Select available consultation hours with explicit details on modality—whether in-person at a specific faculty office room or online via virtual consultation rooms.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#D4A72C] text-[#14532D] flex items-center justify-center font-bold text-sm flex-shrink-0">
                3
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Integration with the Unified Platform
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  FacultyLink functions alongside TrainME 2.0 under the Mother Dashboard umbrella, harmonizing student learning support with faculty professional training management.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Platform Banner */}
        <div className="bg-emerald-950 text-white rounded-2xl p-8 border-l-4 border-[#D4A72C] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-md mb-8">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#D4A72C] font-semibold">
              Mother Dashboard Ecosystem
            </span>
            <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
              FacultyLink is part of the Integrated Faculty-Based Learning and Training Management System: An Enhanced E-Learning and Academic Support Platform.
            </p>
          </div>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-white text-[#14532D] font-bold text-xs hover:bg-slate-100 transition-colors flex-shrink-0"
          >
            Go to Mother Dashboard
          </Link>
        </div>

        {/* Quick Navigation Action */}
        <div className="text-center pt-4">
          <Link
            href="/facultylink/faculty"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#14532D] hover:bg-[#166534] shadow-md transition-colors"
          >
            <span>Open Faculty Directory</span>
            <span>→</span>
          </Link>
        </div>
      </main>

      <FacultyLinkFooter />
    </div>
  );
}
