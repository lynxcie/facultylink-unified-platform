"use client";

import React, { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import FacultyPortalShell from "@/components/facultylink/faculty/FacultyPortalShell";
import type { DbLearningResource } from "@/app/api/learning/resources/route";
import type { DbLearningAssessment } from "@/app/api/learning/assessments/route";
import type { DbAssessmentAttempt } from "@/app/api/learning/attempts/route";
import {
  getDemoUserSnapshot,
  getServerDemoUserSnapshot,
  subscribeDemoUser,
} from "@/lib/authDemo";
import { useLiveUsers } from "@/lib/useLiveUsers";

type HubTab = "materials" | "assessments" | "submissions";

export default function FacultyLearningHubPage() {
  const [activeTab, setActiveTab] = useState<HubTab>("materials");

  const currentUser = useSyncExternalStore(
    subscribeDemoUser,
    getDemoUserSnapshot,
    getServerDemoUserSnapshot
  );
  const { dbUsers } = useLiveUsers();

  // Compute dropdown options strictly from this faculty member's saved subjects & expertise
  const facultyTopicOptions = useMemo(() => {
    const me = dbUsers.find(
      (u) =>
        (currentUser?.id && u.id === currentUser.id) ||
        (currentUser?.email && u.email.toLowerCase() === currentUser.email.toLowerCase())
    );
    const rawList: string[] = [];
    if (me?.subjects) {
      rawList.push(...me.subjects.split(",").map((s) => s.trim()).filter(Boolean));
    }
    if (me?.expertise) {
      rawList.push(...me.expertise.split(",").map((s) => s.trim()).filter(Boolean));
    }
    const unique = Array.from(new Set(rawList));
    if (unique.length > 0) return unique;
    if (currentUser?.department) return [currentUser.department];
    return ["Web Development", "Database Systems"];
  }, [dbUsers, currentUser]);

  // All data below lives in MySQL, scoped to the signed-in faculty member
  const [resources, setResources] = useState<DbLearningResource[]>([]);
  const [assessments, setAssessments] = useState<DbLearningAssessment[]>([]);
  const [submissions, setSubmissions] = useState<DbAssessmentAttempt[]>([]);
  const [hubLoaded, setHubLoaded] = useState(false);
  const [hubError, setHubError] = useState<string | null>(null);

  const facultyId = currentUser?.id || "";

  const fetchHubData = useCallback(async () => {
    if (!facultyId) return;
    const q = encodeURIComponent(facultyId);
    try {
      const [resRes, asRes, subRes] = await Promise.all([
        fetch(`/api/learning/resources?facultyId=${q}`, { cache: "no-store" }),
        fetch(`/api/learning/assessments?facultyId=${q}`, { cache: "no-store" }),
        fetch(`/api/learning/attempts?facultyId=${q}`, { cache: "no-store" }),
      ]);
      if (resRes.ok) {
        const d = await resRes.json();
        if (d.success) setResources(d.resources as DbLearningResource[]);
      }
      if (asRes.ok) {
        const d = await asRes.json();
        if (d.success) setAssessments(d.assessments as DbLearningAssessment[]);
      }
      if (subRes.ok) {
        const d = await subRes.json();
        if (d.success) setSubmissions(d.attempts as DbAssessmentAttempt[]);
      }
      setHubError(null);
      setHubLoaded(true);
    } catch {
      setHubError("Could not reach the server. Showing the last loaded data.");
    }
  }, [facultyId]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchHubData();
    }, 0);
    const onFocus = () => {
      void fetchHubData();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void fetchHubData();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchHubData]);

  // Form state for adding / editing learning material
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resSubject, setResSubject] = useState("");
  const [resType, setResType] = useState<"Reference link" | "Notes" | "Document">("Reference link");
  const [resUrl, setResUrl] = useState("");
  const [resStatus, setResStatus] = useState<"Draft" | "Published">("Published");
  const [resFeedback, setResFeedback] = useState<string | null>(null);

  // Form state for creating assessment
  const [asTitle, setAsTitle] = useState("");
  const [asSubject, setAsSubject] = useState("");
  const [asDesc, setAsDesc] = useState("");
  const [asQuestion, setAsQuestion] = useState("");
  const [choiceA, setChoiceA] = useState("");
  const [choiceB, setChoiceB] = useState("");
  const [choiceC, setChoiceC] = useState("");
  const [correctChoice, setCorrectChoice] = useState<"Choice A" | "Choice B" | "Choice C">("Choice A");
  const [asFeedback, setAsFeedback] = useState<string | null>(null);

  // Keep selected dropdown values synced with faculty's subjects
  useEffect(() => {
    if (facultyTopicOptions.length > 0) {
      const t = setTimeout(() => {
        setResSubject((prev) => (prev && facultyTopicOptions.includes(prev) ? prev : facultyTopicOptions[0]));
        setAsSubject((prev) => (prev && facultyTopicOptions.includes(prev) ? prev : facultyTopicOptions[0]));
      }, 0);
      return () => clearTimeout(t);
    }
  }, [facultyTopicOptions]);

  const resetResourceForm = () => {
    setEditingResourceId(null);
    setResTitle("");
    setResDesc("");
    setResUrl("");
    setResType("Reference link");
    setResStatus("Published");
    if (facultyTopicOptions.length > 0) {
      setResSubject(facultyTopicOptions[0]);
    }
  };

  const [resSaving, setResSaving] = useState(false);
  const [asSaving, setAsSaving] = useState(false);

  const handleStartEditResource = (item: DbLearningResource) => {
    setEditingResourceId(item.id);
    setResTitle(item.title);
    setResDesc(item.description);
    setResSubject(item.subject);
    setResType(item.type);
    setResUrl(item.url || "");
    setResStatus(item.status || "Published");
    setResFeedback(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Handle Save / Update Resource (MySQL)
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyId) {
      setResFeedback("Please sign in as a faculty member to save learning materials.");
      return;
    }
    const requiresUrl = resType === "Reference link";
    if (!resTitle.trim() || !resSubject.trim() || (requiresUrl && !resUrl.trim())) {
      setResFeedback(
        requiresUrl
          ? "Please fill out the title, subject, and a valid resource URL."
          : "Please fill out the title and subject."
      );
      return;
    }

    setResSaving(true);
    setResFeedback(null);
    try {
      const payload = {
        id: editingResourceId || undefined,
        facultyId,
        facultyName: currentUser?.name || "Faculty Member",
        title: resTitle.trim(),
        description: resDesc.trim() || "Supplementary learning material for academic review.",
        subject: resSubject.trim(),
        type: resType,
        url: resUrl.trim(),
        status: resStatus,
      };
      const res = await fetch("/api/learning/resources", {
        method: editingResourceId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setResFeedback(data.message || "Could not save learning resource.");
        return;
      }
      await fetchHubData();
      const wasEditing = Boolean(editingResourceId);
      resetResourceForm();
      setResFeedback(
        wasEditing
          ? "Learning resource updated in database!"
          : "Learning resource saved to database!"
      );
      setTimeout(() => setResFeedback(null), 3000);
    } catch {
      setResFeedback("Could not reach the server. Please try again.");
    } finally {
      setResSaving(false);
    }
  };

  const handleToggleResourceStatus = async (item: DbLearningResource) => {
    if (!facultyId) return;
    const nextStatus = item.status === "Published" ? "Draft" : "Published";
    try {
      const res = await fetch("/api/learning/resources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, facultyId, status: nextStatus }),
      });
      if (res.ok) {
        await fetchHubData();
      }
    } catch {
      setHubError("Could not update resource status.");
    }
  };

  const handleRemoveResource = async (id: string) => {
    if (!facultyId) return;
    try {
      const res = await fetch(
        `/api/learning/resources?id=${encodeURIComponent(id)}&facultyId=${encodeURIComponent(facultyId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        if (editingResourceId === id) {
          resetResourceForm();
        }
        await fetchHubData();
      }
    } catch {
      setHubError("Could not remove learning resource.");
    }
  };

  // Handle Create Assessment (MySQL)
  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyId) {
      setAsFeedback("Please sign in as a faculty member to publish an assessment.");
      return;
    }
    if (!asTitle.trim() || !asSubject.trim() || !asQuestion.trim() || !choiceA.trim() || !choiceB.trim()) {
      setAsFeedback("Please fill out the title, subject, question, and choices.");
      return;
    }

    const options = [choiceA.trim(), choiceB.trim()];
    if (choiceC.trim()) {
      options.push(choiceC.trim());
    } else if (correctChoice === "Choice C") {
      options.push("None of the above");
    }
    const correctIdx =
      correctChoice === "Choice A" ? 0 : correctChoice === "Choice B" ? 1 : Math.min(2, options.length - 1);

    setAsSaving(true);
    setAsFeedback(null);
    try {
      const res = await fetch("/api/learning/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyId,
          facultyName: currentUser?.name || "Faculty Member",
          title: asTitle.trim(),
          subject: asSubject.trim(),
          description: asDesc.trim() || "Knowledge verification check.",
          questions: [
            {
              question: asQuestion.trim(),
              options,
              correctAnswer: correctIdx,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAsFeedback(data.message || "Could not create assessment.");
        return;
      }
      await fetchHubData();
      setAsTitle("");
      setAsDesc("");
      setAsQuestion("");
      setChoiceA("");
      setChoiceB("");
      setChoiceC("");
      setCorrectChoice("Choice A");
      setAsFeedback("Assessment created and saved to database!");
      setTimeout(() => setAsFeedback(null), 3000);
    } catch {
      setAsFeedback("Could not reach the server. Please try again.");
    } finally {
      setAsSaving(false);
    }
  };

  const handleToggleAssessment = async (id: string) => {
    if (!facultyId) return;
    try {
      const res = await fetch(
        `/api/learning/assessments?id=${encodeURIComponent(id)}&facultyId=${encodeURIComponent(facultyId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        await fetchHubData();
      }
    } catch {
      setHubError("Could not unpublish assessment.");
    }
  };

  return (
    <FacultyPortalShell activeKey="learning-hub" crumbTitle="Learning Hub">
      <div className="space-y-6">
        {/* Top Header Block matching Figma Screenshots 2, 3, 4 */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase mb-1">
            LEARNING HUB
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Materials, assessments, and submissions
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Publish focused follow-up learning support and review student results.
          </p>
        </div>

        {hubError && (
          <div className="p-3.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
            {hubError}
          </div>
        )}

        {/* 3 Main Tabs matching Figma Screenshots */}
        <div className="flex items-center gap-2 bg-gray-100/70 p-1.5 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab("materials")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "materials"
                ? "bg-[#0d381e] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Learning Materials
          </button>
          <button
            onClick={() => setActiveTab("assessments")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "assessments"
                ? "bg-[#0d381e] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Assessments
          </button>
          <button
            onClick={() => setActiveTab("submissions")}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === "submissions"
                ? "bg-[#0d381e] text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900 hover:bg-white/50"
            }`}
          >
            Student Submissions
          </button>
        </div>

        {/* TAB 1: LEARNING MATERIALS (Screenshot 2) */}
        {activeTab === "materials" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Add / Edit learning material form */}
            <div
              className={`lg:col-span-6 bg-white rounded-2xl p-6 border shadow-2xs space-y-4 transition ${
                editingResourceId ? "border-[#14532D] ring-2 ring-[#14532D]/15" : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingResourceId ? "Edit learning material" : "Add learning material"}
                  </h3>
                  {editingResourceId && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-[#14532D] border border-emerald-200">
                      Editing
                    </span>
                  )}
                </div>
                {editingResourceId && (
                  <button
                    type="button"
                    onClick={resetResourceForm}
                    className="cursor-pointer px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-gray-600 text-xs font-semibold hover:bg-gray-50 transition"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {resFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium">
                  {resFeedback}
                </div>
              )}

              <form onSubmit={handleSaveResource} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="e.g. Normalization Quick Guide"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={resDesc}
                    onChange={(e) => setResDesc(e.target.value)}
                    placeholder="Brief description of the material..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Subject or topic
                  </label>
                  <select
                    value={resSubject}
                    onChange={(e) => setResSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  >
                    {resSubject && !facultyTopicOptions.includes(resSubject) && (
                      <option value={resSubject}>{resSubject}</option>
                    )}
                    {facultyTopicOptions.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Resource type
                  </label>
                  <select
                    value={resType}
                    onChange={(e) =>
                      setResType(e.target.value as "Reference link" | "Notes" | "Document")
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] bg-white"
                  >
                    <option value="Reference link">Reference link</option>
                    <option value="Notes">Notes</option>
                    <option value="Document">Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {resType === "Reference link"
                      ? "Valid resource URL *"
                      : resType === "Document"
                      ? "Document / Drive URL (optional)"
                      : "Optional reference URL (not required for Notes)"}
                  </label>
                  <input
                    type="url"
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder={
                      resType === "Reference link"
                        ? "https://..."
                        : "Optional — leave blank if not needed"
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required={resType === "Reference link"}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Publication status
                  </label>
                  <select
                    value={resStatus}
                    onChange={(e) =>
                      setResStatus(e.target.value as "Draft" | "Published")
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] bg-white"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={resSaving}
                    className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl bg-[#0d381e] text-white text-xs font-bold hover:bg-[#14532D] disabled:opacity-60 shadow-2xs transition"
                  >
                    {resSaving
                      ? "Saving..."
                      : editingResourceId
                      ? "Update Resource"
                      : "Save Resource"}
                  </button>
                  {editingResourceId && (
                    <button
                      type="button"
                      onClick={resetResourceForm}
                      className="cursor-pointer py-2.5 px-4 rounded-xl border border-gray-300 bg-white text-gray-700 text-xs font-bold hover:bg-gray-50 transition"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Right Column: Your learning materials list matching Screenshot 2 */}
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Your learning materials
                </h3>
              </div>

              <div className="space-y-3">
                {resources.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">
                    No learning materials published yet.
                  </p>
                ) : (
                  resources.map((item) => {
                    const isEditing = editingResourceId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                          isEditing
                            ? "border-[#14532D] bg-emerald-50/40 ring-2 ring-[#14532D]/15"
                            : "border-gray-100 bg-gray-50/40"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-gray-900">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            {item.subject} &bull; {item.type}
                          </div>
                          <span
                            className={`inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                              item.status === "Published"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-gray-100 text-gray-600 border-gray-200"
                            }`}
                          >
                            {item.status || "Published"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditResource(item)}
                            className={`cursor-pointer px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                              isEditing
                                ? "border-[#14532D] bg-[#0d381e] text-white"
                                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {isEditing ? "Editing..." : "Edit"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleResourceStatus(item)}
                            className="cursor-pointer px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-gray-700 text-xs font-medium hover:bg-gray-50 transition"
                          >
                            {item.status === "Draft" ? "Publish" : "Unpublish"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveResource(item.id)}
                            className="cursor-pointer px-2.5 py-1 rounded-lg border border-red-200 bg-white text-red-600 text-xs font-medium hover:bg-red-50 transition"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ASSESSMENTS (Screenshot 3) */}
        {activeTab === "assessments" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Create a short assessment */}
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Create a short assessment
                </h3>
              </div>

              {asFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium">
                  {asFeedback}
                </div>
              )}

              <form onSubmit={handleCreateAssessment} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={asTitle}
                    onChange={(e) => setAsTitle(e.target.value)}
                    placeholder="e.g. Database Foundations Check"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Subject
                  </label>
                  <select
                    value={asSubject}
                    onChange={(e) => setAsSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  >
                    {facultyTopicOptions.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={asDesc}
                    onChange={(e) => setAsDesc(e.target.value)}
                    placeholder="Short description of what is covered..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Question
                  </label>
                  <input
                    type="text"
                    value={asQuestion}
                    onChange={(e) => setAsQuestion(e.target.value)}
                    placeholder="Enter the knowledge check question"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Choice A
                  </label>
                  <input
                    type="text"
                    value={choiceA}
                    onChange={(e) => setChoiceA(e.target.value)}
                    placeholder="First answer choice"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Choice B
                  </label>
                  <input
                    type="text"
                    value={choiceB}
                    onChange={(e) => setChoiceB(e.target.value)}
                    placeholder="Second answer choice"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Choice C
                  </label>
                  <input
                    type="text"
                    value={choiceC}
                    onChange={(e) => setChoiceC(e.target.value)}
                    placeholder="Third answer choice"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Correct answer
                  </label>
                  <select
                    value={correctChoice}
                    onChange={(e) =>
                      setCorrectChoice(e.target.value as "Choice A" | "Choice B" | "Choice C")
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] bg-white"
                  >
                    <option value="Choice A">Choice A</option>
                    <option value="Choice B">Choice B</option>
                    <option value="Choice C">Choice C</option>
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={asSaving}
                    className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-[#0d381e] text-white text-xs font-bold hover:bg-[#14532D] disabled:opacity-60 shadow-2xs transition"
                  >
                    {asSaving ? "Publishing..." : "Publish Assessment"}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Your assessments matching Screenshot 3 */}
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Your assessments
                </h3>
              </div>

              <div className="space-y-3">
                {assessments.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">
                    No assessments published yet.
                  </p>
                ) : (
                  assessments.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-gray-100 bg-gray-50/40 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-gray-900">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {item.subject} &bull; {item.questions.length} question
                          {item.questions.length > 1 ? "s" : ""}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleAssessment(item.id)}
                        className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition shadow-2xs"
                      >
                        Unpublish
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT SUBMISSIONS */}
        {activeTab === "submissions" && (
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Assessment attempts
              </h3>
            </div>

            {submissions.length === 0 ? (
              <p className="text-xs text-gray-500 italic py-4">
                No student assessment submissions yet. Completed student attempts on your published assessments will appear here.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {submissions.map((sub) => (
                  <div key={sub.id} className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-gray-900">
                        {sub.studentName}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        {sub.assessmentTitle} &bull;{" "}
                        {new Date(sub.completedAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {sub.score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </FacultyPortalShell>
  );
}
