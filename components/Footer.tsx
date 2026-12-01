import React from "react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full bg-[#E37D38] text-white border-t-4 border-[#FAD1B0]">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* Platform Identity & Full Title */}
          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white text-[#E37D38] flex items-center justify-center font-extrabold text-base">
                UP
              </div>
              <span className="font-bold text-lg text-white tracking-tight">
                Unified Academic Platform
              </span>
            </div>

            <p className="font-semibold text-sm text-white leading-snug">
              Integrated Faculty-Based Learning and Training Management System: An Enhanced E-Learning and Academic Support Platform
            </p>

            <p className="text-xs text-white/90 max-w-lg leading-relaxed">
              A consolidated institutional solution connecting students, faculty members, and professional training coordinators across a unified digital learning framework.
            </p>

            {/* University Text Identity */}
            <div className="pt-2 text-xs text-[#FFF3D6] font-semibold tracking-wide">
              CARLOS HILADO MEMORIAL STATE UNIVERSITY
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#FFF3D6]">
              Platform Navigation
            </h4>
            <ul className="space-y-2 text-sm text-white/95">
              <li>
                <Link href="/#home" className="hover:text-white hover:underline transition-colors">
                  Mother Dashboard Home
                </Link>
              </li>
              <li>
                <Link href="/#applications" className="hover:text-white hover:underline transition-colors">
                  System Applications
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-white hover:underline transition-colors">
                  About Platform
                </Link>
              </li>
            </ul>
          </div>

          {/* Integrated Application Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#FFF3D6]">
              Unified Applications
            </h4>
            <ul className="space-y-2 text-sm text-white/95">
              <li>
                <Link href="/facultylink" className="hover:text-white hover:underline transition-colors flex items-center gap-1.5">
                  <span className="text-xs text-[#FFF3D6]">›</span>
                  <span>FacultyLink</span>
                </Link>
              </li>
              <li>
                <Link href="/trainme" className="hover:text-white hover:underline transition-colors flex items-center gap-1.5">
                  <span className="text-xs text-[#FFF3D6]">›</span>
                  <span>TrainME 2.0</span>
                </Link>
              </li>
            </ul>
            <div className="pt-3">
              <span className="inline-block text-[11px] font-mono px-2.5 py-1 rounded bg-white/15 text-white border border-white/25">
                Phase 1: Mother Dashboard
              </span>
            </div>
          </div>
        </div>

        {/* Required Academic Presentation Disclaimer */}
        <div className="mt-12 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/90">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="w-2 h-2 rounded-full bg-[#FFF3D6] flex-shrink-0" />
            <p className="font-medium text-white">
              Prototype for academic presentation. Not an official CHMSU deployment.
            </p>
          </div>
          <div className="text-[11px] text-white/80 font-mono">
            All rights reserved © 2026 Academic Research Project
          </div>
        </div>
      </div>
    </footer>
  );
}
