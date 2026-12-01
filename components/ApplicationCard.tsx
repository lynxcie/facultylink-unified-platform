import React from "react";
import Link from "next/link";

export interface ApplicationCardProps {
  id: string;
  accent?: "green" | "blue";
  title: string;
  tagline: string;
  badgeText: string;
  description: string;
  href: string;
  buttonText: string;
  highlights: string[];
  icon: React.ReactNode;
}

export default function ApplicationCard({
  accent = "green",
  title,
  tagline,
  badgeText,
  description,
  href,
  buttonText,
  highlights,
  icon,
}: ApplicationCardProps) {
  const isBlue = accent === "blue";

  return (
    <div className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
      {/* Decorative Top Accent Bar */}
      <div
        className={`h-1.5 w-full transition-transform duration-300 group-hover:scale-x-105 origin-left ${
          isBlue
            ? "bg-gradient-to-r from-[#5BA4E5] to-[#EA7C2B]"
            : "bg-gradient-to-r from-[#667B3A] to-[#EA7C2B]"
        }`}
      />

      <div className="p-6 sm:p-8 flex flex-col flex-1">
        {/* Header with Icon & Category Badge */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div
            className={`w-14 h-14 rounded-xl flex items-center justify-center border transition-colors duration-300 shadow-sm ${
              isBlue
                ? "bg-[#EBF5FD] text-[#4B97DB] border-[#C5E2FA] group-hover:bg-[#5BA4E5] group-hover:text-white"
                : "bg-[#F4F7EC] text-[#667B3A] border-[#D9E3C3] group-hover:bg-[#667B3A] group-hover:text-white"
            }`}
          >
            {icon}
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border tracking-wide ${
              isBlue
                ? "bg-[#EBF5FD] text-[#3E8AD1] border-[#C5E2FA]"
                : "bg-[#F4F7EC] text-[#556830] border-[#D4DFBC]"
            }`}
          >
            {badgeText}
          </span>
        </div>

        {/* Card Title & Tagline */}
        <div className="mb-3">
          <h3
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight transition-colors ${
              isBlue
                ? "text-[#3E8AD1] group-hover:text-[#5BA4E5]"
                : "text-[#52642D] group-hover:text-[#667B3A]"
            }`}
          >
            {title}
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-[#EA7C2B] uppercase tracking-wider mt-0.5">
            {tagline}
          </p>
        </div>

        {/* Main Application Description */}
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
          {description}
        </p>

        {/* Core Capability Highlights */}
        <div className="mt-auto mb-8 pt-4 border-t border-slate-100">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Core Academic Services
          </h4>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
            {highlights.map((item, index) => (
              <li key={index} className="flex items-center gap-2.5">
                <span
                  className={`flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center font-bold text-[10px] ${
                    isBlue
                      ? "bg-[#DCEEFB] text-[#3E8AD1]"
                      : "bg-[#E9F0D8] text-[#556830]"
                  }`}
                >
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Primary Action Button */}
        <div>
          <Link
            href={href}
            className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-white shadow-md hover:shadow-lg transition-all duration-200 group/btn focus:outline-none focus:ring-2 focus:ring-[#EA7C2B] focus:ring-offset-2 ${
              isBlue
                ? "bg-[#5BA4E5] hover:bg-[#4693D8] active:bg-[#3682C7]"
                : "bg-[#667B3A] hover:bg-[#5B6E33] active:bg-[#52642D]"
            }`}
          >
            <span>{buttonText}</span>
            <svg
              className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
