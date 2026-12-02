"use client";

import { useState } from "react";
import Link from "next/link";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#F2995A] text-slate-900 shadow-md border-b-2 border-[#E37D38]/30">
      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
        {/* Platform Identity */}
        <Link href="/" className="group flex flex-col transition-opacity hover:opacity-90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-extrabold text-base shadow-sm">
              UP
            </div>
            <div>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 block leading-tight">
                Integrated Faculty-Based LMS
              </span>
              <span className="text-xs text-slate-900/75 font-semibold tracking-wide block">
                Enhanced E-Learning & Academic Support Platform
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2 text-sm font-semibold">
          <Link
            href="/#home"
            className="px-3 py-2 rounded-md hover:bg-black/10 text-slate-900 transition-colors"
          >
            Home
          </Link>
          <Link
            href="/#applications"
            className="px-3 py-2 rounded-md hover:bg-black/10 text-slate-900 transition-colors"
          >
            Applications
          </Link>
          <Link
            href="/#about"
            className="px-3 py-2 rounded-md hover:bg-black/10 text-slate-900 transition-colors"
          >
            About
          </Link>
        </nav>

        {/* User Utilities (Notifications + Profile) */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Notifications Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-full hover:bg-black/10 text-slate-900 transition-colors relative focus:outline-none focus:ring-2 focus:ring-slate-900/40"
              aria-label="View notifications"
              title="Notifications"
            >
              {/* Bell Icon */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {/* Unread indicator */}
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-slate-900 rounded-full ring-2 ring-[#F2995A]" />
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-3 text-slate-800 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-xs tracking-wider uppercase text-slate-500">
                    System Announcements
                  </span>
                  <span className="text-[11px] bg-[#FFF5EC] text-[#E37D38] border border-[#FAD1B0] font-semibold px-2 py-0.5 rounded-full">
                    2 New
                  </span>
                </div>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="px-4 py-2.5 hover:bg-slate-50 transition-colors">
                    <p className="font-medium text-xs text-[#E37D38]">Unified Portal Initial Launch</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Mother Dashboard connecting FacultyLink and TrainME 2.0 is online.
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">Just now</span>
                  </div>
                  <div className="px-4 py-2.5 hover:bg-slate-50 transition-colors">
                    <p className="font-medium text-xs text-[#E37D38]">Consultation Schedules</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Faculty office consultation hours updated for the semester.
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">2 hours ago</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Pill */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-900/20">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shadow-sm">
              AU
            </div>
            <div className="text-left hidden lg:block">
              <span className="text-xs font-bold block leading-tight text-slate-900">
                Academic Member
              </span>
              <span className="text-[10px] text-slate-900/75 font-medium block">
                Portal Guest / Faculty
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center gap-2">
          {/* Mobile Notification Button */}
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg hover:bg-black/10 text-slate-900 relative focus:outline-none"
            aria-label="View notifications"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-slate-900 rounded-full ring-2 ring-[#F2995A]" />
          </button>

          {/* Hamburger Menu Icon */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-black/10 text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/40"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#E37D38] border-t border-white/15 px-4 py-4 space-y-2">
          <Link
            href="/#home"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10 text-white"
          >
            Home
          </Link>
          <Link
            href="/#applications"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10 text-white"
          >
            Applications
          </Link>
          <Link
            href="/#about"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10 text-white"
          >
            About
          </Link>
          <div className="pt-3 border-t border-white/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white text-[#E37D38] font-bold text-xs flex items-center justify-center border border-[#FFF3D6]">
                AU
              </div>
              <div>
                <span className="text-xs font-semibold block text-white">Academic Member</span>
                <span className="text-[10px] text-white/85">Portal Guest</span>
              </div>
            </div>
            <span className="text-[11px] text-[#FFF3D6] font-mono">Academic Prototype</span>
          </div>
        </div>
      )}
    </header>
  );
}
