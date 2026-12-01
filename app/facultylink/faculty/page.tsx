import Link from "next/link";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";
import FacultyDirectoryView from "@/components/facultylink/FacultyDirectoryView";

export default function FacultyDirectoryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <FacultyLinkHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[#14532D] transition-colors">
            Mother Dashboard
          </Link>
          <span>/</span>
          <Link href="/facultylink" className="hover:text-[#14532D] transition-colors">
            FacultyLink
          </Link>
          <span>/</span>
          <span className="text-[#14532D] font-bold">Faculty Directory</span>
        </nav>

        {/* Directory Header Banner */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-semibold uppercase tracking-wider mb-3">
            <span className="w-2 h-2 rounded-full bg-[#D4A72C]" />
            Academic Mentorship Network
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#14532D] tracking-tight">
            Faculty Directory
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
            Browse our university faculty members, examine their subjects and research expertise, and select verified consultation schedules for personalized academic support.
          </p>
        </div>

        {/* Interactive Search & Filter Directory View */}
        <FacultyDirectoryView />
      </main>

      <FacultyLinkFooter />
    </div>
  );
}
