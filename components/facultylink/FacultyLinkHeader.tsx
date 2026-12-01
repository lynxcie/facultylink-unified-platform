"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  clearDemoUser,
  subscribeDemoUser,
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
} from "@/lib/authDemo";

export default function FacultyLinkHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cached, referentially stable snapshot to prevent infinite re-render loops
  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const handleLogout = () => {
    clearDemoUser();
    router.push("/facultylink/login");
  };

  // Determine navigation links based on user authentication state and role
  let navLinks: { label: string; href: string }[] = [];

  if (!currentUser) {
    // 1. Public / Guest Navigation (Not Logged In)
    // Strictly displays only: Home, Faculty Directory, About the System
    navLinks = [
      { label: "Home", href: "/facultylink" },
      { label: "Faculty Directory", href: "/facultylink/faculty" },
      { label: "About the System", href: "/facultylink/about" },
    ];
  } else if (currentUser.role === "student") {
    // 2. Student Navigation (After Student Login)
    // Authenticated student interface matching Figma POC
    navLinks = [
      { label: "Dashboard", href: "/facultylink/student" },
      { label: "Find Faculty", href: "/facultylink/student/find-faculty" },
      { label: "My Academic Support", href: "/facultylink/student/requests" },
      { label: "Messages", href: "/facultylink/student/messages" },
      { label: "Learning Hub", href: "/facultylink/student/learning-hub" },
    ];
  } else if (currentUser.role === "faculty") {
    // 3. Faculty Navigation
    navLinks = [
      { label: "Home", href: "/facultylink" },
      { label: "Faculty Directory", href: "/facultylink/faculty" },
      { label: "Faculty Workspace", href: "/facultylink/faculty-portal" },
      { label: "About the System", href: "/facultylink/about" },
    ];
  } else if (currentUser.role === "admin") {
    // 4. Admin Navigation
    navLinks = [
      { label: "Home", href: "/facultylink" },
      { label: "Faculty Directory", href: "/facultylink/faculty" },
      { label: "Admin Portal", href: "/facultylink/admin" },
      { label: "About the System", href: "/facultylink/about" },
    ];
  }

  // Initials for avatar
  const userInitials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  const portalDestination =
    currentUser?.role === "student"
      ? "/facultylink/student"
      : currentUser?.role === "faculty"
      ? "/facultylink/faculty-portal"
      : "/facultylink/admin";

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-sm border-b border-slate-200">
      {/* Top Unified System Switcher Bar */}
      <div className="w-full bg-[#14532D] text-white text-xs py-1.5 px-4 sm:px-8 border-b border-[#D4A72C]/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5">
          <div className="flex items-center gap-2 font-medium text-slate-200">
            <span className="w-2 h-2 rounded-full bg-[#D4A72C]" />
            <span className="tracking-wide">CHMSU Unified Academic Platform</span>
            <span className="text-white/40 hidden sm:inline">|</span>
            <span className="text-[#D4A72C] font-semibold hidden sm:inline">FacultyLink Subsystem</span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <Link
              href="/"
              className="text-slate-200 hover:text-white flex items-center gap-1 font-semibold transition-colors underline underline-offset-2 hover:text-[#D4A72C]"
            >
              <span>← Return to Mother Dashboard</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main FacultyLink Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
        {/* Brand Identity */}
        <Link href="/facultylink" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#14532D] text-white flex items-center justify-center font-extrabold text-base border-2 border-[#D4A72C] shadow-sm group-hover:bg-[#166534] transition-colors">
            FL
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black text-[#14532D] tracking-tight block leading-tight">
                FacultyLink
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-[#14532D] border border-emerald-200">
                Academic Support
              </span>
            </div>
            <span className="text-xs text-slate-500 font-medium block">
              Student-Faculty Consultation &amp; Resource Portal
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-emerald-50 text-[#14532D] font-bold"
                    : "text-slate-600 hover:text-[#14532D] hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Auth / Profile Area */}
        <div className="hidden sm:flex items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <Link
                href={portalDestination}
                className="flex items-center gap-2 hover:opacity-85 transition"
                title={`Open ${currentUser.role} workspace`}
              >
                <div className="w-8 h-8 rounded-full bg-[#14532D] text-white font-bold text-xs flex items-center justify-center border border-[#D4A72C]">
                  {userInitials}
                </div>
                <div className="text-left text-xs">
                  <span className="font-bold text-slate-800 block leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-emerald-800 font-semibold capitalize">
                    {currentUser.role}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded transition-colors ml-1"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/facultylink/login"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-slate-100 border border-slate-300 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/facultylink/register"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] shadow-sm transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-700 focus:outline-none"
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
        <div className="lg:hidden bg-slate-50 border-t border-slate-200 px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#14532D]"
            >
              {link.label}
            </Link>
          ))}

          <div className="pt-3 border-t border-slate-200">
            {currentUser ? (
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-sm text-slate-800 block">{currentUser.name}</span>
                  <span className="text-xs text-slate-500 capitalize">{currentUser.role}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-semibold text-red-600 px-2 py-1 rounded bg-red-50"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/facultylink/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-3 py-2 rounded-lg text-xs font-semibold text-[#14532D] border border-slate-300 bg-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/facultylink/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#14532D]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
