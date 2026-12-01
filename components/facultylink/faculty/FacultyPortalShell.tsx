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

interface FacultyPortalShellProps {
  children: React.ReactNode;
  activeKey: "dashboard" | "consultations" | "messages" | "learning-hub" | "profile";
  crumbTitle: string;
}

export default function FacultyPortalShell({
  children,
  activeKey,
  crumbTitle,
}: FacultyPortalShellProps) {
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
        pathname || "/facultylink/faculty-portal"
      )}`;
      router.replace(redirectUrl);
    }
  }, [mounted, currentUser, pathname, router]);

  // Loading state while mounting or redirecting
  if (!mounted || !currentUser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-sans text-gray-800">
        <div className="bg-white max-w-sm w-full p-8 rounded-2xl border border-gray-200 shadow-sm text-center space-y-4">
          <div className="w-10 h-10 border-3 border-emerald-200 border-t-[#0d381e] rounded-full animate-spin mx-auto" />
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Verifying Faculty Workspace Access
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Guest access is restricted. Redirecting to faculty login...
            </p>
          </div>
          <div className="pt-2">
            <Link
              href={`/facultylink/login?redirect=${encodeURIComponent(
                pathname || "/facultylink/faculty-portal"
              )}`}
              className="text-xs font-semibold text-[#14532D] hover:underline"
            >
              Click here if not redirected automatically →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Role Access Restriction: Only faculty may access the Faculty Workspace
  if (currentUser.role !== "faculty") {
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
              Faculty Workspace Access Only
            </h2>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              You are currently signed in as <strong>{currentUser.name}</strong> with the{" "}
              <strong className="capitalize">{currentUser.role}</strong> role. This workspace is reserved exclusively for university faculty members.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            {currentUser.role === "student" ? (
              <Link
                href="/facultylink/student"
                className="block w-full py-2.5 px-4 bg-[#0d381e] text-white rounded-xl text-xs font-bold hover:bg-[#14532D] shadow-sm transition"
              >
                Go to Student Portal
              </Link>
            ) : (
              <Link
                href="/facultylink/admin"
                className="block w-full py-2.5 px-4 bg-[#0d381e] text-white rounded-xl text-xs font-bold hover:bg-[#14532D] shadow-sm transition"
              >
                Go to Admin Management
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

  // 5 Faculty Portal Nav Items matching Figma Screenshot 9
  const navItems = [
    {
      key: "dashboard",
      label: "Dashboard",
      href: "/facultylink/faculty-portal",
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
      key: "consultations",
      label: "Consultation Management",
      href: "/facultylink/faculty-portal/consultations",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      key: "messages",
      label: "Messages",
      href: "/facultylink/faculty-portal/messages",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      ),
    },
    {
      key: "learning-hub",
      label: "Learning Hub",
      href: "/facultylink/faculty-portal/learning-hub",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
      ),
    },
    {
      key: "profile",
      label: "My Profile",
      href: "/facultylink/faculty-portal/profile",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      ),
    },
  ];

  const handleLogout = () => {
    clearDemoUser();
    router.push("/facultylink/login");
  };

  const userName = currentUser.name || "Dr. Elena Villanueva";
  const userInitials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row font-sans text-gray-800 antialiased">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#0d381e] text-white px-4 py-3 flex items-center justify-between border-b border-emerald-900 sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-700/60 flex items-center justify-center text-emerald-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
              />
            </svg>
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight">FacultyLink</span>
            <span className="block text-[10px] text-emerald-300">Faculty Portal</span>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded text-emerald-200 hover:text-white hover:bg-emerald-800"
          aria-label="Toggle navigation"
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

      {/* Sidebar (Desktop & Mobile Drawer) matching Figma Screenshot 9 */}
      <aside
        className={`w-64 bg-[#0d381e] text-white flex-shrink-0 flex flex-col justify-between transition-all duration-200 z-40 ${
          mobileMenuOpen ? "fixed inset-y-0 left-0" : "hidden md:flex"
        }`}
      >
        <div className="p-5 flex flex-col">
          {/* Brand header */}
          <Link href="/facultylink" className="flex items-center gap-3 mb-8 group">
            <div className="w-10 h-10 rounded-xl bg-emerald-800/80 flex items-center justify-center text-emerald-300 border border-emerald-700/50 shadow-inner group-hover:bg-emerald-700 transition">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
                />
              </svg>
            </div>
            <div>
              <div className="font-bold text-lg text-white leading-tight tracking-tight">FacultyLink</div>
              <div className="text-[11px] text-emerald-200/70 font-medium">Academic Support Platform</div>
            </div>
          </Link>

          {/* Section Category Header */}
          <div className="text-[11px] font-bold text-[#D4A72C] uppercase tracking-wider px-3 mb-3">
            Faculty Portal
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#16532d] text-white shadow-sm font-semibold"
                      : "text-emerald-100/75 hover:text-white hover:bg-emerald-800/40"
                  }`}
                >
                  <span className={isActive ? "text-white" : "text-emerald-300"}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-5 border-t border-emerald-900/60 bg-[#0a2c17]/50">
          <div className="text-[11px] text-emerald-300/60 leading-relaxed">
            <p className="font-semibold text-emerald-200/80">Local demo only</p>
            <p>Not an official CHMSU deployment.</p>
          </div>
          <div className="mt-3 pt-3 border-t border-emerald-900/40 flex items-center justify-between text-xs text-emerald-200/60">
            <Link href="/" className="hover:text-emerald-100 underline decoration-emerald-600">
              Mother Dashboard
            </Link>
            <Link href="/facultylink" className="hover:text-emerald-100 underline decoration-emerald-600">
              Public Site
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header matching Figma */}
        <header className="h-16 bg-white border-b border-gray-200/80 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div>
            <div className="text-[11px] font-medium text-gray-400 leading-tight">
              Academic Support Workspace
            </div>
            <div className="text-base font-bold text-gray-900 leading-tight tracking-tight">
              {crumbTitle}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Interactive Notification Bell */}
            <NotificationBell user={currentUser} />

            {/* Faculty User Profile Pill matching Figma */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-3 pl-1 pr-2 py-1 rounded-full hover:bg-gray-100 transition text-left"
              >
                {/* Dark green circle avatar with faculty initials EV */}
                <div className="w-8 h-8 rounded-full bg-[#0d381e] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  {userInitials}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-gray-900 leading-tight">{userName}</div>
                  <div className="text-[11px] text-gray-400 font-medium leading-tight">Faculty</div>
                </div>
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-1">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-800">{userName}</p>
                    <p className="text-[11px] text-gray-500 truncate">{currentUser.email}</p>
                    <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">ID: {currentUser.idNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-[#14532D] font-semibold hover:bg-emerald-50"
                  >
                    Account Settings &amp; Password
                  </button>
                  <Link
                    href="/facultylink/faculty-portal/profile"
                    className="block px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    Edit Public Profile
                  </Link>
                  <Link
                    href="/facultylink"
                    className="block px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    FacultyLink Public Home
                  </Link>
                  <Link
                    href="/"
                    className="block px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    Mother Dashboard
                  </Link>
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-medium"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-6 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">{children}</main>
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
