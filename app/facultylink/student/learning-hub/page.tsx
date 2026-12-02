"use client";

import React, { useState, useEffect, useCallback, useMemo, useSyncExternalStore, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import StudentPortalShell from "@/components/facultylink/student/StudentPortalShell";
import type { DbLearningResource } from "@/app/api/learning/resources/route";
import type { DbLearningAssessment } from "@/app/api/learning/assessments/route";
import type { DbAssessmentAttempt } from "@/app/api/learning/attempts/route";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";

type HubTab = "resources" | "assessments";

type StudentAssessmentView = DbLearningAssessment & {
  status: "pending" | "completed";
  score?: string;
};

function LearningHubInner() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<HubTab>(
    tabParam === "assessments" ? "assessments" : "resources"
  );

  useEffect(() => {
    if (tabParam === "assessments" || tabParam === "resources") {
      const t = setTimeout(() => setActiveTab(tabParam), 0);
      return () => clearTimeout(t);
    }
  }, [tabParam]);

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );

  const [publishedResources, setPublishedResources] = useState<DbLearningResource[]>([]);
  const [rawAssessments, setRawAssessments] = useState<DbLearningAssessment[]>([]);
  const [studentAttempts, setStudentAttempts] = useState<
    Record<string, { score: string; completedAt: string }>
  >({});

  const studentId = currentUser?.id || "";

  const fetchStudentHub = useCallback(async () => {
    if (!studentId) return;
    const q = encodeURIComponent(studentId);
    try {
      const [resRes, asRes, attRes] = await Promise.all([
        fetch(`/api/learning/resources?studentId=${q}`, { cache: "no-store" }),
        fetch(`/api/learning/assessments?studentId=${q}`, { cache: "no-store" }),
        fetch(`/api/learning/attempts?studentId=${q}`, { cache: "no-store" }),
      ]);
      if (resRes.ok) {
        const d = await resRes.json();
        if (d.success && Array.isArray(d.resources)) {
          setPublishedResources(d.resources as DbLearningResource[]);
        }
      }
      if (asRes.ok) {
        const d = await asRes.json();
        if (d.success && Array.isArray(d.assessments)) {
          setRawAssessments(d.assessments as DbLearningAssessment[]);
        }
      }
      if (attRes.ok) {
        const d = await attRes.json();
        if (d.success && Array.isArray(d.attempts)) {
          const map: Record<string, { score: string; completedAt: string }> = {};
          (d.attempts as DbAssessmentAttempt[]).forEach((att) => {
            map[att.assessmentId] = { score: att.score, completedAt: att.completedAt };
          });
          setStudentAttempts(map);
        }
      }
    } catch {
      // ignore transient errors
    }
  }, [studentId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchStudentHub();
    }, 0);
    const onFocus = () => {
      void fetchStudentHub();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void fetchStudentHub();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchStudentHub]);

  const assessments: StudentAssessmentView[] = useMemo(
    () =>
      rawAssessments.map((a) => {
        const attempt = studentAttempts[a.id];
        return {
          ...a,
          status: attempt ? "completed" : "pending",
          score: attempt ? attempt.score : undefined,
        };
      }),
    [rawAssessments, studentAttempts]
  );

  const [activeResourceModal, setActiveResourceModal] =
    useState<DbLearningResource | null>(null);

  // Active Quiz Modal state
  const [activeQuiz, setActiveQuiz] = useState<StudentAssessmentView | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizCorrectAnswers, setQuizCorrectAnswers] = useState<number[]>([]);
  const [quizScore, setQuizScore] = useState<{ correct: number; total: number } | null>(null);

  const handleStartQuiz = (assessment: StudentAssessmentView) => {
    setActiveQuiz(assessment);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuizSubmitting(false);
    setQuizError(null);
    setQuizCorrectAnswers([]);
    setQuizScore(null);
  };

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    if (quizSubmitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIndex]: optionIndex,
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz || !studentId) return;
    setQuizSubmitting(true);
    setQuizError(null);
    try {
      const answers = activeQuiz.questions.map((_, idx) => selectedAnswers[idx] ?? -1);
      const res = await fetch("/api/learning/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId: activeQuiz.id,
          studentId,
          studentName: currentUser?.name || "Student",
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setQuizError(data.message || "Could not submit assessment.");
        return;
      }
      setQuizScore({ correct: data.correct, total: data.total });
      setQuizCorrectAnswers(Array.isArray(data.correctAnswers) ? data.correctAnswers : []);
      setQuizSubmitted(true);
      await fetchStudentHub();
    } catch {
      setQuizError("Could not reach the server. Please try again.");
    } finally {
      setQuizSubmitting(false);
    }
  };

  return (
    <StudentPortalShell activeKey="learning-hub" crumbTitle="Learning Hub">
      <div className="space-y-7">
        {/* Top Header Block */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#556830] uppercase mb-1">
            LEARNING HUB
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Resources for continued learning
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Open faculty-shared materials and complete short knowledge checks.
          </p>
        </div>

        {/* Tab Controls matching Figma */}
        <div className="flex items-center gap-2 bg-gray-100/70 p-1.5 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab("resources")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "resources"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Resources
          </button>
          <button
            onClick={() => setActiveTab("assessments")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "assessments"
                ? "bg-[#52642D] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Assessments
          </button>
        </div>

        {/* TAB 1: RESOURCES matching Figma */}
        {activeTab === "resources" && (
          publishedResources.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-gray-100 shadow-2xs text-center space-y-3">
              <h3 className="text-base font-bold text-gray-900">
                No learning resources yet
              </h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                Once you request academic support from a faculty member, any learning materials they publish will appear here.
              </p>
              <div className="pt-1">
                <Link
                  href="/facultylink/student/find-faculty"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] transition"
                >
                  Find Faculty →
                </Link>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publishedResources.map((resource) => (
              <div
                key={resource.id}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between hover:shadow-xs transition"
              >
                <div>
                  {/* Category Type */}
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#556830] mb-3">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                    <span>{resource.type}</span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-bold text-gray-900 mb-1.5">
                    {resource.title}
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-6">
                    {resource.description}
                  </p>

                  {/* Subject and Author */}
                  <div className="border-t border-gray-100 pt-3 mb-6">
                    <div className="text-xs font-semibold text-gray-800">
                      {resource.subject}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      By {resource.facultyAuthor}
                    </div>
                  </div>
                </div>

                {/* Open Resource Button */}
                <button
                  onClick={() => setActiveResourceModal(resource)}
                  className="w-full py-2.5 px-4 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition flex items-center justify-center gap-1.5"
                >
                  <span>Open Resource</span>
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
          )
        )}

        {/* TAB 2: ASSESSMENTS matching Figma */}
        {activeTab === "assessments" && (
          assessments.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-gray-100 shadow-2xs text-center space-y-3">
              <h3 className="text-base font-bold text-gray-900">
                No assessments available yet
              </h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                Assessments from a faculty member unlock here once your consultation with them has been marked Completed.
              </p>
              <div className="pt-1">
                <Link
                  href="/facultylink/student/find-faculty"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#52642D] text-white text-xs font-bold hover:bg-[#556830] transition"
                >
                  Find Faculty →
                </Link>
              </div>
            </div>
          ) : (
          <div className="space-y-4">
            {assessments.map((assessment) => {
              const isCompleted = assessment.status === "completed";
              return (
                <div
                  key={assessment.id}
                  className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:shadow-xs transition"
                >
                  <div className="space-y-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                      {assessment.subject}
                    </span>

                    <h3 className="text-base sm:text-lg font-bold text-gray-900">
                      {assessment.title}
                    </h3>

                    <p className="text-xs text-gray-500 max-w-xl">
                      {assessment.description}
                    </p>

                    <div className="text-xs text-gray-400">
                      By {assessment.facultyAuthor} · {assessment.questionCount} questions
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {isCompleted && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Completed · {assessment.score || "1/1"}
                      </span>
                    )}

                    <button
                      onClick={() => handleStartQuiz(assessment)}
                      className="px-5 py-2.5 bg-[#52642D] text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#556830] shadow-xs transition"
                    >
                      {isCompleted ? "Try Again" : "Start Assessment"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )
        )}
      </div>

      {/* Resource Viewer Modal */}
      {activeResourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 my-8 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between pb-4 border-b border-gray-100">
              <div>
                <span className="text-xs font-bold text-[#556830] uppercase tracking-wider">
                  {activeResourceModal.subject} · {activeResourceModal.type}
                </span>
                <h3 className="text-xl font-bold text-gray-900 mt-1">
                  {activeResourceModal.title}
                </h3>
                <p className="text-xs text-gray-400">
                  Author: {activeResourceModal.facultyAuthor}
                </p>
              </div>
              <button
                onClick={() => setActiveResourceModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close resource modal"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Document Content Body */}
            <div className="flex-1 overflow-y-auto py-5 space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed">
              {activeResourceModal.id === "res-1" ? (
                <>
                  <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-950 mb-1">
                      Overview: Relational Database Normalization
                    </h4>
                    <p className="text-emerald-900 text-xs">
                      Normalization organizes database tables to reduce redundancy and improve data integrity.
                    </p>
                  </div>

                  <h5 className="font-bold text-gray-900 text-sm">1. First Normal Form (1NF)</h5>
                  <p>
                    A relation is in 1NF if and only if all underlying domains contain only atomic (indivisible) values, and each attribute value is a single value from the domain of that attribute.
                  </p>

                  <h5 className="font-bold text-gray-900 text-sm">2. Second Normal Form (2NF)</h5>
                  <p>
                    A table is in 2NF if it is in 1NF and no non-prime attribute is dependent on any proper subset of any candidate key of the table (no partial dependencies).
                  </p>

                  <h5 className="font-bold text-gray-900 text-sm">3. Third Normal Form (3NF)</h5>
                  <p>
                    A relation is in 3NF if it is in 2NF and there is no transitive dependency for non-prime attributes on a candidate key.
                  </p>
                </>
              ) : activeResourceModal.id === "res-2" ? (
                <>
                  <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-950 mb-1">
                      Worked Examples: Confidence Intervals (CI)
                    </h4>
                    <p className="text-emerald-900 text-xs">
                      A confidence interval provides a range of plausible values for an unknown population parameter based on sample data.
                    </p>
                  </div>

                  <h5 className="font-bold text-gray-900 text-sm">Standard Formula (Mean with known variance)</h5>
                  <p className="font-mono bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-xs">
                    CI = x̄ ± (z* × (σ / √n))
                  </p>

                  <h5 className="font-bold text-gray-900 text-sm">Correct Academic Interpretation</h5>
                  <p>
                    &quot;We are 95% confident that the true population mean falls between the calculated lower and upper bounds.&quot; (It does NOT mean there is a 95% probability that the parameter is in that specific fixed interval).
                  </p>
                </>
              ) : (
                <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-100 space-y-2">
                  <h4 className="font-bold text-emerald-950">
                    Resource Description
                  </h4>
                  <p className="text-emerald-900 text-xs sm:text-sm leading-relaxed">
                    {activeResourceModal.description || "Faculty-published learning resource."}
                  </p>
                </div>
              )}

              {/* Clickable Resource URL Box */}
              {(() => {
                const resolvedUrl =
                  activeResourceModal.url?.includes("example.edu") &&
                  activeResourceModal.id === "res-1"
                    ? "https://en.wikipedia.org/wiki/Database_normalization"
                    : activeResourceModal.url?.includes("example.edu") &&
                      activeResourceModal.id === "res-2"
                    ? "https://www.khanacademy.org/math/statistics-probability/confidence-intervals-one-mean"
                    : activeResourceModal.url;
                if (!resolvedUrl || !/^https?:\/\//i.test(resolvedUrl)) return null;
                return (
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                        Resource URL
                      </span>
                      <a
                        href={resolvedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#556830] hover:underline truncate block"
                      >
                        {resolvedUrl}
                      </a>
                    </div>
                    <a
                      href={resolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#52642D] hover:bg-[#556830] text-white text-xs font-bold whitespace-nowrap transition shadow-2xs"
                    >
                      Open External Link ↗
                    </a>
                  </div>
                );
              })()}
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-[11px] text-gray-400">
                Shared exclusively through FacultyLink Academic Support
              </span>
              <button
                onClick={() => setActiveResourceModal(null)}
                className="px-4 py-2 bg-[#52642D] text-white rounded-xl text-xs font-semibold hover:bg-[#556830]"
              >
                Done Reading
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz / Assessment Modal */}
      {activeQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="text-[11px] font-bold text-[#556830] uppercase tracking-wider">
                  Knowledge Check · {activeQuiz.subject}
                </span>
                <h3 className="text-lg font-bold text-gray-900">
                  {activeQuiz.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveQuiz(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close quiz"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Questions Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-6">
              {quizSubmitted && quizScore ? (
                <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h4 className="text-xl font-bold text-gray-900">
                    Assessment Completed!
                  </h4>
                  <p className="text-sm font-semibold text-emerald-900">
                    Your Score: {quizScore.correct} / {quizScore.total} (
                    {Math.round((quizScore.correct / quizScore.total) * 100)}%)
                  </p>
                  <p className="text-xs text-gray-600">
                    Your result has been recorded in your History &amp; Records tab.
                  </p>
                </div>
              ) : null}

              {quizError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                  {quizError}
                </div>
              )}

              {activeQuiz.questions.map((q, qIdx) => {
                const userChoice = selectedAnswers[qIdx];
                return (
                  <div key={q.id} className="space-y-3">
                    <p className="text-xs sm:text-sm font-bold text-gray-900">
                      {qIdx + 1}. {q.question}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = userChoice === optIdx;
                        const isCorrect = quizCorrectAnswers[qIdx] === optIdx;

                        let styleClasses = "border-gray-200 hover:bg-gray-50 text-gray-700";
                        if (quizSubmitted) {
                          if (isCorrect) {
                            styleClasses = "bg-emerald-100/70 border-emerald-600 text-emerald-950 font-semibold";
                          } else if (isSelected && !isCorrect) {
                            styleClasses = "bg-red-50 border-red-400 text-red-900";
                          }
                        } else if (isSelected) {
                          styleClasses = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => handleSelectOption(qIdx, optIdx)}
                            className={`w-full p-3 rounded-xl border text-left text-xs transition flex items-start gap-3 ${styleClasses}`}
                          >
                            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center flex-shrink-0 text-[11px] font-bold">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                Close
              </button>

              {!quizSubmitted ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={
                    quizSubmitting ||
                    Object.keys(selectedAnswers).length <
                      activeQuiz.questions.length
                  }
                  className="cursor-pointer px-5 py-2.5 bg-[#52642D] text-white rounded-xl text-xs font-bold hover:bg-[#556830] disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition"
                >
                  {quizSubmitting ? "Submitting..." : "Submit Answers"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveQuiz(null)}
                  className="px-5 py-2.5 bg-[#52642D] text-white rounded-xl text-xs font-bold hover:bg-[#556830] shadow-xs transition"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </StudentPortalShell>
  );
}

export default function LearningHubPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-xs text-gray-500">
          Loading Learning Hub...
        </div>
      }
    >
      <LearningHubInner />
    </Suspense>
  );
}
