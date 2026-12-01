import React from "react";

export default function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-24 bg-white border-t border-slate-200 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF5EC] border border-[#FAD1B0] text-[#E37D38] text-xs font-semibold tracking-wider uppercase mb-4">
            <span className="w-2 h-2 rounded-full bg-[#F2995A]" />
            Unified Institutional Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            About the Unified Academic Platform
          </h2>
          <div className="w-20 h-1 bg-gradient-to-r from-[#F2995A] via-[#667B3A] to-[#5BA4E5] mx-auto my-4 rounded-full" />
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            The platform brings academic support and faculty training management applications
            together in one accessible environment, harmonizing learning assistance, faculty
            consultation, and institutional professional development under a single centralized umbrella.
          </p>
        </div>

        {/* 3 Pillars / Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Pillar 1 — Olive Green */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#F8FAFC] border border-slate-200 shadow-sm hover:border-[#B9CA96] transition-all duration-200">
            <div className="w-12 h-12 rounded-xl bg-[#667B3A] text-white flex items-center justify-center font-bold text-lg mb-5 shadow-sm">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#52642D] mb-2">
              Integrated Academic Support
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Provides direct student-to-faculty consultation conduits through FacultyLink, streamlining advisory sessions, academic assistance requests, and curated course resource repositories.
            </p>
          </div>

          {/* Pillar 2 — Baby Blue */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#F8FAFC] border border-slate-200 shadow-sm hover:border-[#A8D4F7] transition-all duration-200">
            <div className="w-12 h-12 rounded-xl bg-[#5BA4E5] text-white flex items-center justify-center font-bold text-lg mb-5 shadow-sm">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#3E8AD1] mb-2">
              Faculty Training & Needs Analysis
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Equips academic departments and stakeholders with TrainME 2.0 to assess institutional competencies, discover data-driven training recommendations, and manage professional upskilling.
            </p>
          </div>

          {/* Pillar 3 — Soft Peach / Apricot */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#F8FAFC] border border-slate-200 shadow-sm hover:border-[#FAD1B0] transition-all duration-200">
            <div className="w-12 h-12 rounded-xl bg-[#F2995A] text-white flex items-center justify-center font-bold text-lg mb-5 shadow-sm">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#E37D38] mb-2">
              Unified Mother Dashboard
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Acts as the central operational hub, connecting independent academic systems through unified authentication identity, seamless navigation, and standardized university aesthetics.
            </p>
          </div>
        </div>

        {/* Institutional Statement Box */}
        <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#E37D38] via-[#F2995A] to-[#F7AE72] text-white border-l-4 border-[#FFF3D6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-md">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-amber-200 font-semibold">
              Institutional Objective
            </span>
            <p className="text-sm sm:text-base text-emerald-50 max-w-3xl leading-relaxed">
              To deliver an enhanced, dignified e-learning and faculty support infrastructure that fosters university-wide collaboration, optimizes instructional performance, and broadens access to academic resources.
            </p>
          </div>
          <div className="flex-shrink-0">
            <span className="inline-block px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-mono font-medium border border-white/25">
              System Gateway v1.0
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
