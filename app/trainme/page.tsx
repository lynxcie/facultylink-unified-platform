import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function TrainMEPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-12 sm:py-16">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[#E37D38] transition-colors">
            Mother Dashboard
          </Link>
          <span>/</span>
          <span className="text-[#3E8AD1] font-semibold">TrainME 2.0</span>
        </nav>

        {/* Placeholder Content Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Accent Header Line */}
          <div className="h-2 w-full bg-gradient-to-r from-[#5BA4E5] to-[#74B9F0]" />

          <div className="p-8 sm:p-12">
            {/* Status Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF5FD] border border-[#C5E2FA] text-[#3E8AD1] text-xs font-semibold uppercase tracking-wider mb-6">
              <span className="w-2 h-2 rounded-full bg-[#5BA4E5]" />
              Application Module • Connected to Mother Dashboard
            </div>

            {/* Application Title */}
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#3E8AD1] tracking-tight mb-2">
              TrainME 2.0
            </h1>
            <p className="text-sm sm:text-base font-semibold text-[#E37D38] uppercase tracking-wider mb-6">
              Training Needs Analysis & Recommendation Platform
            </p>

            {/* Application Scope Description */}
            <div className="p-5 rounded-xl bg-[#EBF5FD]/50 border border-[#C5E2FA] text-slate-700 text-sm sm:text-base leading-relaxed mb-8">
              <p className="font-medium text-slate-900 mb-1">Application Scope:</p>
              A training needs analysis, recommendation, and management platform that connects clients with trainers and training opportunities.
            </div>

            {/* Development Notice */}
            <div className="border-l-4 border-[#5BA4E5] pl-4 py-3 bg-[#EBF5FD]/60 rounded-r-xl mb-8">
              <h2 className="text-sm font-bold text-[#2563A8]">
                Phase 1 Prototype Notice
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                This is a placeholder page indicating successful integration with the Mother Dashboard. Internal application features—such as training needs assessment forms, recommendation algorithms, and trainer directories—will be integrated in the upcoming development phase.
              </p>
            </div>

            {/* Navigation Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 border-t border-slate-100">
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white bg-[#F2995A] hover:bg-[#E37D38] shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#FAD1B0]"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span>Return to Mother Dashboard</span>
              </Link>
              <Link
                href="/facultylink"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white bg-[#667B3A] hover:bg-[#5B6E33] shadow-sm transition-all"
              >
                <span>Open FacultyLink</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
