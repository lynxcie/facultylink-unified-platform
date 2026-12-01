import Header from "@/components/Header";
import ApplicationCard from "@/components/ApplicationCard";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      {/* 1. Header Component */}
      <Header />

      <main className="flex-1 flex flex-col">
        {/* 2. Welcome / Hero Section */}
        <section id="home" className="relative py-16 sm:py-24 lg:py-28 bg-gradient-to-br from-[#FFF5EC] via-[#F8FAFC] to-[#EBF5FD]/60 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-4xl mx-auto text-center">
              {/* Institution & Platform Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#FAD1B0] text-[#E37D38] shadow-sm text-xs sm:text-sm font-semibold tracking-wide mb-6">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F2995A] animate-pulse" />
                <span>Central Academic Gateway • Unified Platform</span>
              </div>

              {/* Welcoming Heading & Platform Name */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight sm:leading-tight mb-4">
                Integrated Faculty-Based Learning and Training Management System
              </h1>

              {/* Enhanced Subtitle */}
              <p className="text-lg sm:text-2xl font-semibold text-[#E37D38] tracking-normal mb-6">
                An Enhanced E-Learning and Academic Support Platform
              </p>

              {/* Soft Peach / Olive Green / Baby Blue Divider Accent */}
              <div className="w-28 h-1.5 bg-gradient-to-r from-[#F2995A] via-[#667B3A] to-[#5BA4E5] mx-auto rounded-full mb-8 shadow-sm" />

              {/* Brief Introduction Explaining the Unified Platform */}
              <p className="text-base sm:text-lg text-[#1F2937]/80 leading-relaxed max-w-3xl mx-auto mb-10">
                Welcome to the central landing dashboard. This unified platform integrates two dedicated university applications—
                <strong className="text-[#556830] font-bold"> FacultyLink </strong> and
                <strong className="text-[#3E8AD1] font-bold"> TrainME 2.0 </strong>—into
                one streamlined, accessible digital environment designed to advance academic consultation, instructional resource sharing, and faculty professional development.
              </p>

              {/* Call-to-Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="#applications"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-[#F2995A] hover:bg-[#E37D38] active:bg-[#D46E2A] shadow-md hover:shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#FAD1B0] focus:ring-offset-2"
                >
                  <span>Select Application</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </a>
                <a
                  href="#about"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm text-[#E37D38] bg-[#FFF5EC] hover:bg-[#FFE9D6] border border-[#FAD1B0] shadow-sm hover:shadow transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#F2995A]"
                >
                  <span>About Platform</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Application Selection Section */}
        <section id="applications" className="py-16 sm:py-24 bg-[#F8FAFC] scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            {/* Section Heading & Orientation */}
            <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-16">
              <span className="text-xs uppercase tracking-widest text-[#F2995A] font-bold block mb-2">
                Available Modules
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Select an Application to Continue
              </h2>
              <div className="w-20 h-1 bg-gradient-to-r from-[#F2995A] via-[#667B3A] to-[#5BA4E5] mx-auto my-3 rounded-full" />
              <p className="text-sm sm:text-base text-[#64748B] max-w-xl mx-auto">
                Choose the appropriate portal below to access student-faculty academic support or professional training services.
              </p>
            </div>

            {/* Application Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 max-w-5xl mx-auto">
              {/* CARD 1: FACULTYLINK */}
              <ApplicationCard
                id="facultylink"
                accent="green"
                title="FACULTYLINK"
                tagline="Academic Support & Mentorship Platform"
                badgeText="Academic Support Portal"
                description="An academic support platform that connects students with faculty members for consultations, learning resources, and academic assistance."
                href="/facultylink"
                buttonText="Open FacultyLink"
                highlights={[
                  "Student-Faculty Consultation Scheduling",
                  "Academic Resource & Learning Material Repository",
                  "Course Inquiry & Advisory Assistance",
                ]}
                icon={
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 14v7" />
                  </svg>
                }
              />

              {/* CARD 2: TRAINME 2.0 */}
              <ApplicationCard
                id="trainme"
                accent="blue"
                title="TRAINME 2.0"
                tagline="Training Needs Analysis & Management Platform"
                badgeText="Training & Development Portal"
                description="A training needs analysis, recommendation, and management platform that connects clients with trainers and training opportunities."
                href="/trainme"
                buttonText="Open TrainME 2.0"
                highlights={[
                  "Comprehensive Training Needs Analysis (TNA)",
                  "Data-Driven Training Recommendations",
                  "Facilitator Directory & Opportunity Management",
                ]}
                icon={
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                }
              />
            </div>
          </div>
        </section>

        {/* 4. About Section */}
        <AboutSection />
      </main>

      {/* 5. Footer Component */}
      <Footer />
    </div>
  );
}
