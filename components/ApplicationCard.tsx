import React from "react";
import Link from "next/link";

export interface ApplicationCardProps {
  id: string;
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
  title,
  tagline,
  badgeText,
  description,
  href,
  buttonText,
  highlights,
  icon,
}: ApplicationCardProps) {
  return (
    <div className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
      {/* Decorative Top Accent Bar in Gold */}
      <div className="h-1.5 w-full bg-[#D4A72C] transition-transform duration-300 group-hover:scale-x-105 origin-left" />

      <div className="p-6 sm:p-8 flex flex-col flex-1">
        {/* Header with Icon & Category Badge */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="w-14 h-14 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center border border-emerald-100 group-hover:bg-[#14532D] group-hover:text-white transition-colors duration-300 shadow-sm">
            {icon}
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 tracking-wide">
            {badgeText}
          </span>
        </div>

        {/* Card Title & Tagline */}
        <div className="mb-3">
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#14532D] tracking-tight group-hover:text-[#166534] transition-colors">
            {title}
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-[#D4A72C] uppercase tracking-wider mt-0.5">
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
                <span className="flex-shrink-0 w-4 h-4 rounded-full bg-emerald-100 text-[#14532D] flex items-center justify-center font-bold text-[10px]">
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
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-white bg-[#14532D] hover:bg-[#166534] active:bg-[#0f3d21] shadow-md hover:shadow-lg transition-all duration-200 group/btn focus:outline-none focus:ring-2 focus:ring-[#D4A72C] focus:ring-offset-2"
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
