import { Suspense } from "react";
import FacultyLinkHeader from "@/components/facultylink/FacultyLinkHeader";
import FacultyLinkFooter from "@/components/facultylink/FacultyLinkFooter";
import PublicFacultyProfileClient from "@/components/facultylink/PublicFacultyProfileClient";

async function ProfileLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicFacultyProfileClient facultyId={id} />;
}

export default function FacultyProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1F2937]">
      <Suspense fallback={<div className="h-16 bg-white border-b border-slate-200" />}>
        <FacultyLinkHeader />
      </Suspense>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <Suspense
          fallback={
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              Loading faculty profile...
            </div>
          }
        >
          <ProfileLoader params={params} />
        </Suspense>
      </main>

      <FacultyLinkFooter />
    </div>
  );
}
