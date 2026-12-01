"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  subscribeDemoUser,
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
} from "@/lib/authDemo";

export default function FacultyHeroActions() {
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  if (currentUser?.role === "student") {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          href="/facultylink/student"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#667B3A] hover:bg-[#5B6E33] active:bg-[#52642D] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#EA7C2B] focus:ring-offset-2"
        >
          <span>Go to Student Dashboard</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </Link>
        <Link
          href="/facultylink/faculty"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-[#3E8AD1] bg-[#EBF5FD] hover:bg-[#DCEEFB] border border-[#C5E2FA] shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#74B9F0]"
        >
          <span>Explore Faculty Directory</span>
        </Link>
        <a
          href="#how-it-works"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-slate-600 hover:text-slate-900 transition-all"
        >
          <span>How It Works</span>
        </a>
      </div>
    );
  }

  if (currentUser?.role === "faculty") {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          href="/facultylink/faculty-portal"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#667B3A] hover:bg-[#5B6E33] active:bg-[#52642D] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#EA7C2B] focus:ring-offset-2"
        >
          <span>Open Faculty Workspace</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </Link>
        <Link
          href="/facultylink/faculty"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-[#3E8AD1] bg-[#EBF5FD] hover:bg-[#DCEEFB] border border-[#C5E2FA] shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#74B9F0]"
        >
          <span>Explore Faculty Directory</span>
        </Link>
      </div>
    );
  }

  if (currentUser?.role === "admin") {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          href="/facultylink/admin"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#667B3A] hover:bg-[#5B6E33] active:bg-[#52642D] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#EA7C2B] focus:ring-offset-2"
        >
          <span>Open Admin Portal</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </Link>
        <Link
          href="/facultylink/faculty"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-[#3E8AD1] bg-[#EBF5FD] hover:bg-[#DCEEFB] border border-[#C5E2FA] shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#74B9F0]"
        >
          <span>Explore Faculty Directory</span>
        </Link>
      </div>
    );
  }

  // Guest / Unauthenticated State: Strictly public actions only
  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
      <Link
        href="/facultylink/faculty"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#667B3A] hover:bg-[#5B6E33] active:bg-[#52642D] shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#EA7C2B] focus:ring-offset-2"
      >
        <span>Explore Faculty Directory</span>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
        </svg>
      </Link>
      <Link
        href="/facultylink/login"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-[#3E8AD1] bg-[#EBF5FD] hover:bg-[#DCEEFB] border border-[#C5E2FA] shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#74B9F0]"
      >
        <span>Sign In to Portal</span>
      </Link>
      <a
        href="#how-it-works"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-slate-600 hover:text-slate-900 transition-all"
      >
        <span>How Consultation Works</span>
      </a>
    </div>
  );
}
