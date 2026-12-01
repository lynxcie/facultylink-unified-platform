import React from "react";
import Link from "next/link";

export default function FacultyLinkFooter() {
  return (
    <footer className="w-full bg-[#52642D] text-white border-t-4 border-[#EA7C2B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand & Purpose */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EA7C2B] text-white flex items-center justify-center font-black text-sm">
                FL
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                FacultyLink
              </span>
            </div>

            <p className="text-sm font-semibold text-slate-100">
              Academic Support & Faculty Consultation Platform
            </p>

            <p className="text-xs text-slate-200/85 leading-relaxed max-w-sm">
              An academic support platform that connects students with faculty members for consultations, learning resources, and academic assistance.
            </p>

            <div className="text-xs text-amber-200 font-semibold pt-1">
              Carlos Hilado Memorial State University (CHMSU)
            </div>
          </div>

          {/* FacultyLink Quick Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              FacultyLink Services
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-100/90">
              <li>
                <Link href="/facultylink" className="hover:text-white hover:underline transition-colors">
                  FacultyLink Home
                </Link>
              </li>
              <li>
                <Link href="/facultylink/faculty" className="hover:text-white hover:underline transition-colors">
                  Faculty Directory
                </Link>
              </li>
              <li>
                <Link href="/facultylink#how-it-works" className="hover:text-white hover:underline transition-colors">
                  How Consultation Works
                </Link>
              </li>
              <li>
                <Link href="/facultylink/about" className="hover:text-white hover:underline transition-colors">
                  About the System
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Unified Platform Navigation */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Unified Platform Context
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-100/90">
              <li>
                <Link href="/" className="hover:text-white hover:underline transition-colors flex items-center gap-1.5">
                  <span className="text-xs text-[#EA7C2B]">‹</span>
                  <span>Mother Dashboard (Central Landing)</span>
                </Link>
              </li>
              <li>
                <Link href="/trainme" className="hover:text-white hover:underline transition-colors flex items-center gap-1.5">
                  <span className="text-xs text-[#9CCCF4]">›</span>
                  <span>TrainME 2.0 (Training Management)</span>
                </Link>
              </li>
              <li>
                <Link href="/facultylink/login" className="hover:text-white hover:underline transition-colors">
                  Student & Faculty Sign In
                </Link>
              </li>
              <li>
                <Link href="/facultylink/register" className="hover:text-white hover:underline transition-colors">
                  Account Registration
                </Link>
              </li>
            </ul>

            <div className="pt-2">
              <span className="inline-block text-[11px] font-mono px-2.5 py-1 rounded bg-white/10 text-sky-100 border border-white/15">
                Component Subsystem: FacultyLink v1.0
              </span>
            </div>
          </div>
        </div>

        {/* Mandatory Academic Disclaimer */}
        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-200/80">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="w-2 h-2 rounded-full bg-[#EA7C2B] flex-shrink-0" />
            <p className="font-medium text-slate-100">
              Prototype for academic presentation. Not an official CHMSU deployment.
            </p>
          </div>
          <div className="text-[11px] text-slate-200/70 font-mono">
            Integrated Faculty-Based LMS Platform © 2026
          </div>
        </div>
      </div>
    </footer>
  );
}
