"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  clearDemoUser,
  subscribeDemoUser,
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  useIsMounted,
} from "@/lib/authDemo";
import AccountProfileModal from "@/components/facultylink/AccountProfileModal";
import NotificationBell from "@/components/facultylink/NotificationBell";

interface AdminPortalShellProps {
  children: React.ReactNode;
  activeKey: "dashboard" | "users" | "faculty-directory" | "reports";
  crumbTitle: string;
}

export default function AdminPortalShell({
  children,
  activeKey,
  crumbTitle,
}: AdminPortalShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useIsMounted();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  // Strict role-based protection: redirect unauthenticated guests to login
  useEffect(() => {
    if (!mounted) return;
    if (!currentUser) {
      const redirectUrl = `/facultylink/login?redirect=${encodeURIComponent(
        pathname || "/facultylink/admin"
      )}`;
      router.replace(redirectUrl);
    }
  }, [mounted, currentUser, pathname, router]);

  // Loading state while mounting or redirecting
  if (!mounted || !currentUser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-sans text-gray-800">
        <div className="bg-white max-w-sm w-full p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="w-10 h-10 border-3 border-emerald-200 border-t-[#52642D] rounded-full animate-spin mx-auto" />
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Verifying Administrator Access
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Guest access is restricted. Redirecting to login...
            </p>
          </div>
          <div className="pt-2">
            <Link
              href={`/facultylink/login?redirect=${encodeURIComponent(
                pathname || "/facultylink/admin"
              )}`}
              className="text-xs font-semibold text-[#556830] hover:underline"
            >
              Click here if not redirected automatically →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Role Access Restriction: Only admin may access the Admin Portal
  if (currentUser.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-sans text-gray-800">
        <div className="bg-white max-w-md w-full p-8 rounded-2xl border border-gray-200 shadow-lg text-center space-y-5 animate-in fade-in">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center font-bold text-2xl border border-amber-200">
            !
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              Role Access Restricted
            </span>
            <h2 className="text-xl font-bold text-gray-900 mt-3">
              Administrator Management Restricted
            </h2>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              You are currently signed in as <strong>{currentUser.name}</strong> with the{" "}
              <strong className="capitalize">{currentUser.role}</strong> role. This workspace is reserved exclusively for system administrators.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            {currentUser.role === "student" ? (
              <Link
                href="/facultylink/student"
                className="block w-full py-2.5 px-4 bg-[#52642D] text-white rounded-xl text-xs font-bold hover:bg-[#556830] shadow-sm transition"
              >
                Go to Student Portal
              </Link>
            ) : (
              <Link
                href="/facultylink/faculty-portal"
                className="block w-full py-2.5 px-4 bg-[#52642D] text-white rounded-xl text-xs font-bold hover:bg-[#556830] shadow-sm transition"
              >
                Go to Faculty Workspace
              </Link>
            )}

            <Link
              href="/facultylink"
              className="block w-full py-2.5 px-4 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-200 transition"
            >
              Return to FacultyLink Home
            </Link>

            <button
              type="button"
              onClick={() => {
                clearDemoUser();
                router.push("/facultylink/login");
              }}
              className="block w-full py-2 px-4 text-xs font-semibold text-red-600 hover:underline pt-1"
            >
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4 Admin Portal Nav Items matching Figma Screenshots 1, 2, 3, 4
  const navItems = [
    {
      key: "dashboard",
      label: "Dashboard",
      href: "/facultylink/admin",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
    },
    {
      key: "users",
      label: "User Management",
      href: "/facultylink/admin/users",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
    },
    {
      key: "faculty-directory",
      label: "Faculty Directory",
      href: "/facultylink/admin/faculty-directory",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 14l9-5-9-5-9 5 9 5z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 14l9-5-9-5-9 5 9 5zm0 0v6"
          />
        </svg>
      ),
    },
    {
      key: "reports",
      label: "Reports",
      href: "/facultylink/admin/reports",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
    },
  ];

  const handleLogout = () => {
    clearDemoUser();
    router.push("/facultylink/login");
  };

  const userName = currentUser.name || "Administrator";
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AD";

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row font-sans text-gray-800">
      {/* Mobile Top App Bar */}
      <div className="lg:hidden bg-[#52642D] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 shadow-sm border-b border-white/15">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3E4D21] flex items-center justify-center font-bold text-xs border border-white/20">
            FL
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-white leading-tight">
              FacultyLink
            </div>
            <div className="text-[10px] text-[#E5EDD5]">
              Admin Portal
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-[#E5EDD5] hover:text-white hover:bg-white/10 focus:outline-none"
          aria-label="Toggle Navigation Menu"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Dark Green Sidebar matching Figma Screens */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#52642D] text-white flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:h-screen lg:sticky lg:top-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Brand Header */}
          <div className="p-6 pb-4">
            <Link href="/facultylink" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white border border-white/20 shadow-xs group-hover:bg-white/20 transition">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6" />
                </svg>
              </div>
              <div>
                <span className="text-base font-bold text-white tracking-tight block leading-tight">
                  FacultyLink
                </span>
                <span className="text-[11px] text-[#E5EDD5]/85 block">
                  Academic Support Platform
                </span>
              </div>
            </Link>

            {/* Portal Section Label in Figma Gold */}
            <div className="mt-8 mb-2 px-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#D4A72C]">
                ADMIN PORTAL
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-3 space-y-1">
            {navItems.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-[#3E4D21] text-white shadow-2xs font-bold border-l-2 border-[#B9CA96]"
                      : "text-[#EEF3E3]/85 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <span className={isActive ? "text-[#D4A72C]" : "text-[#D6E2BE]"}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Return Links */}
          <div className="px-3 pt-4 pb-2 border-t border-white/15 space-y-1">
            <Link
              href="/facultylink"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-[11px] font-medium text-[#E5EDD5] hover:text-white hover:bg-white/10 transition"
            >
              <span>← Public Home</span>
            </Link>
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-[11px] font-medium text-[#E5EDD5] hover:text-white hover:bg-white/10 transition"
            >
              <span>← Mother Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/15 bg-[#3F4E22]/70">
          <div className="text-[11px] font-semibold text-[#EEF3E3] leading-snug">
            FacultyLink Portal
          </div>
          <div className="text-[10px] text-[#D6E2BE]/80">
            Academic Support Platform
          </div>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Breadcrumb & User Pill Bar */}
        <header className="bg-white border-b border-gray-200 px-6 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          {/* Breadcrumb matching Figma */}
          <div>
            <div className="text-[11px] font-medium text-gray-400 leading-tight">
              Academic Support Workspace
            </div>
            <div className="text-sm font-bold text-gray-800 leading-tight">
              {crumbTitle}
            </div>
          </div>

          {/* User Controls matching Figma Top Right */}
          <div className="flex items-center gap-4">
            {/* Interactive Notification Bell */}
            <NotificationBell user={currentUser} />

            {/* Profile Dropdown / Pill matching Figma: AR Alex Reyes Admin */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-3 p-1 pl-1.5 pr-2 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200 transition"
              >
                <div className="w-8 h-8 rounded-xl bg-[#52642D] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                  {userInitials}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-gray-900 leading-tight">
                    {userName}
                  </div>
                  <div className="text-[10px] text-gray-400 font-medium">
                    Admin
                  </div>
                </div>
                <svg
                  className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                    userDropdownOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-lg border border-gray-200 py-2 z-50 text-xs">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <div className="font-bold text-gray-900">{userName}</div>
                    <div className="text-gray-500 text-[11px] truncate">
                      {currentUser.email || "admin.demo@example.com"}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="w-full text-left px-4 py-2 text-[#556830] hover:bg-emerald-50 font-semibold"
                  >
                    Edit My Profile
                  </button>

                  <Link
                    href="/facultylink/admin"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block px-4 py-2 text-gray-700 hover:bg-gray-50 font-medium"
                  >
                    Admin Dashboard
                  </Link>

                  <Link
                    href="/facultylink"
                    onClick={() => setUserDropdownOpen(false)}
                    className="block px-4 py-2 text-gray-700 hover:bg-gray-50 font-medium"
                  >
                    FacultyLink Home
                  </Link>

                  <div className="border-t border-gray-100 my-1" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 font-medium"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {profileModalOpen && (
        <AccountProfileModal
          user={currentUser}
          onClose={() => setProfileModalOpen(false)}
        />
      )}
    </div>
  );
}
