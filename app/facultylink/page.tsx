import Link from "next/link";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";
import FacultyHeroActions from "@/components/facultylink/FacultyHeroActions";
import FacultyMetricsRibbon from "@/components/facultylink/FacultyMetricsRibbon";
import FeaturedFacultySection from "@/components/facultylink/FeaturedFacultySection";

export default function FacultyLinkHomePage() {

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      {/* FacultyLink Header */}
      <FacultyLinkHeader />

      <main className="flex-1 flex flex-col">
        {/* 1. Hero Section */}
        <section className="relative py-16 sm:py-24 bg-gradient-to-b from-[#F4F7EC] via-[#F8FAFC] to-[#F8FAFC] border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-4xl mx-auto text-center">
              {/* Institutional Affiliation Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#D4DFBC] text-[#556830] shadow-sm text-xs font-semibold tracking-wide mb-6">
                <span className="w-2.5 h-2.5 rounded-full bg-[#667B3A]" />
                <span>Academic Support Subsystem</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#475827] tracking-tight leading-tight mb-4">
                Empowering Student Success Through Faculty Mentorship
              </h1>

              {/* Tagline */}
              <p className="text-lg sm:text-2xl font-bold text-[#667B3A] mb-6">
                Academic Support, Consultations & Guided Learning Assistance
              </p>

              {/* Olive Divider */}
              <div className="w-20 h-1.5 bg-[#8DA654] mx-auto rounded-full mb-8 shadow-sm" />

              {/* Purpose Description */}
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-3xl mx-auto mb-10">
                FacultyLink is an academic support platform that connects students with faculty members for consultations, learning resources, and academic assistance. Whether you need subject reinforcement, thesis advising, or curriculum guidance, find verified faculty schedules right here.
              </p>

              {/* Primary Call to Actions (Role-governed) */}
              <FacultyHeroActions />
            </div>
          </div>
        </section>

        {/* 2. Key Metrics Ribbon (Live MySQL) */}
        <FacultyMetricsRibbon />

        {/* 3. How It Works Section */}
        <section id="how-it-works" className="py-16 sm:py-24 bg-[#F8FAFC] scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-16">
              <span className="text-xs font-bold uppercase tracking-widest text-[#7C9448] block mb-2">
                Simple Consultation Flow
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#475827] tracking-tight">
                How FacultyLink Works
              </h2>
              <div className="w-16 h-1 bg-[#8DA654] mx-auto my-3 rounded-full" />
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Connect directly with professors and subject experts in three structured steps.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Step 1 */}
              <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm relative">
                <div className="w-12 h-12 rounded-xl bg-[#F4F7EC] text-[#556830] border border-[#D4DFBC] font-extrabold text-lg flex items-center justify-center mb-5">
                  1
                </div>
                <h3 className="text-lg font-bold text-[#475827] mb-2">
                  Browse Faculty by Subject
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Search the faculty directory by professor name, specialized topic, or department to find mentors suited to your academic assistance needs.
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm relative">
                <div className="w-12 h-12 rounded-xl bg-[#7C9448] text-white font-extrabold text-lg flex items-center justify-center mb-5">
                  2
                </div>
                <h3 className="text-lg font-bold text-[#475827] mb-2">
                  Select an Available Slot
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Review verified in-person office hours or virtual consultation slots. Pick a date and time that matches your course schedule.
                </p>
              </div>

              {/* Step 3 */}
              <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm relative">
                <div className="w-12 h-12 rounded-xl bg-[#52642D] text-white font-extrabold text-lg flex items-center justify-center mb-5">
                  3
                </div>
                <h3 className="text-lg font-bold text-[#475827] mb-2">
                  Receive Academic Assistance
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Submit your consultation agenda and receive personalized guidance, code reviews, thesis feedback, or conceptual clarity.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Featured Faculty Section (Live MySQL) */}
        <FeaturedFacultySection />

        {/* 5. Benefits Overview Section */}
        <section className="py-16 sm:py-24 bg-[#F8FAFC] border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-3xl mx-auto text-center mb-12">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#475827]">
                Designed for Students & Faculty Members
              </h2>
              <div className="w-16 h-1 bg-[#8DA654] mx-auto my-3 rounded-full" />
              <p className="text-sm text-slate-600">
                Enhancing university-level communication, advisory tracking, and student support.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* For Students */}
              <div className="p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-widest text-[#7C9448] block mb-2">
                  For University Students
                </span>
                <h3 className="text-xl font-bold text-[#475827] mb-4">
                  Streamlined Consultation Access
                </h3>
                <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>No more guesswork with office consultation availability.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>Structured consultation topics prepare faculty ahead of meetings.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>Direct access to subject experts for thesis advising & technical inquiries.</span>
                  </li>
                </ul>
              </div>

              {/* For Faculty */}
              <div className="p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-widest text-[#556830] block mb-2">
                  For Faculty Members
                </span>
                <h3 className="text-xl font-bold text-[#475827] mb-4">
                  Organized Mentorship Schedules
                </h3>
                <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>Publish designated office consultation windows with zero schedule overlap.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>Review student agenda questions prior to in-person or virtual sessions.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-4 h-4 rounded-full bg-[#E9F0D8] text-[#556830] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">✓</span>
                    <span>Seamless integration with university institutional goals and e-learning standards.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Call to Action Banner */}
        <section className="py-14 bg-gradient-to-r from-[#52642D] to-[#667B3A] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">
              Ready to Connect with a Faculty Member?
            </h2>
            <p className="text-sm sm:text-base text-slate-100 max-w-xl mx-auto mb-8">
              Search available faculty schedules, review subject qualifications, and request your consultation slot today.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/facultylink/faculty"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm text-[#475827] bg-white hover:bg-[#F4F7EC] shadow-md transition-colors"
              >
                Browse All Faculty Members
              </Link>
              <Link
                href="/facultylink/register"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm text-white bg-white/15 hover:bg-white/25 border border-white/25 transition-colors"
              >
                Create Student Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* FacultyLink Footer */}
      <FacultyLinkFooter />
    </div>
  );
}
