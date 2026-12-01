"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import AdminPortalShell from "@/components/facultylink/admin/AdminPortalShell";
import { useLiveUsers } from "@/lib/useLiveUsers";
import type { DbConsultationRequest } from "@/app/api/consultations/requests/route";

export default function AdminReportsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [facultyFilter, setFacultyFilter] = useState<string>("All");
  const [studentFilter, setStudentFilter] = useState<string>("All");
  const [requests, setRequests] = useState<DbConsultationRequest[]>([]);
  const { dbUsers } = useLiveUsers();

  const fetchAllRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/consultations/requests", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.requests)) {
        setRequests(data.requests as DbConsultationRequest[]);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void fetchAllRequests();
    }, 0);
    const onFocus = () => {
      void fetchAllRequests();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      void fetchAllRequests();
    }, 15000);
    return () => {
      clearTimeout(t0);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchAllRequests]);

  // Distinct real faculty & student names from MySQL users and requests
  const facultyOptions = useMemo(() => {
    const names = new Set<string>();
    dbUsers.filter((u) => u.role === "faculty").forEach((u) => names.add(u.name));
    requests.forEach((r) => {
      if (r.facultyName) names.add(r.facultyName);
    });
    return Array.from(names).sort();
  }, [dbUsers, requests]);

  const studentOptions = useMemo(() => {
    const names = new Set<string>();
    dbUsers.filter((u) => u.role === "student").forEach((u) => names.add(u.name));
    requests.forEach((r) => {
      if (r.studentName) names.add(r.studentName);
    });
    return Array.from(names).sort();
  }, [dbUsers, requests]);

  // Filter requests based on status, faculty, and student selection
  const filteredRequests = requests.filter((r) => {
    const matchesStatus = statusFilter === "All" || r.status === statusFilter;
    const matchesFaculty = facultyFilter === "All" || r.facultyName === facultyFilter;
    const matchesStudent = studentFilter === "All" || r.studentName === studentFilter;
    return matchesStatus && matchesFaculty && matchesStudent;
  });

  // Calculate status breakdown for filtered requests
  const countByStatus = {
    Pending: filteredRequests.filter((r) => r.status === "Pending").length,
    Approved: filteredRequests.filter((r) => r.status === "Approved").length,
    "Alternative Time Proposed": filteredRequests.filter(
      (r) => r.status === "Alternative Time Proposed"
    ).length,
    Completed: filteredRequests.filter((r) => r.status === "Completed").length,
    Declined: filteredRequests.filter((r) => r.status === "Declined").length,
    Cancelled: filteredRequests.filter((r) => r.status === "Cancelled").length,
  };

  const maxCount = Math.max(...Object.values(countByStatus), 1);

  // Live Student & Faculty KPI counts from MySQL
  const totalRegisteredStudents = dbUsers.filter((u) => u.role === "student").length;
  const totalApprovedFaculty = dbUsers.filter(
    (u) => u.role === "faculty" && u.status === "Active" && u.isApproved
  ).length;
  const uniqueStudentsInReport = new Set(
    filteredRequests.map((r) => r.studentId || r.studentName)
  ).size;
  const uniqueFacultyInReport = new Set(
    filteredRequests.map((r) => r.facultyId || r.facultyName)
  ).size;
  const completionRate =
    filteredRequests.length > 0
      ? Math.round((countByStatus.Completed / filteredRequests.length) * 100)
      : 0;

  // Calculate feedback summary & 1-5 star distribution from real MySQL feedback
  const requestsWithFeedback = filteredRequests.filter((r) => r.feedback);
  const averageRatingNum =
    requestsWithFeedback.length > 0
      ? requestsWithFeedback.reduce((acc, curr) => acc + (curr.feedback?.rating || 0), 0) /
        requestsWithFeedback.length
      : null;
  const averageRating = averageRatingNum !== null ? averageRatingNum.toFixed(1) : "—";

  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: requestsWithFeedback.filter((r) => r.feedback?.rating === star).length,
  }));

  // Live per-faculty workload & rating breakdown
  const facultyBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        total: number;
        completed: number;
        active: number;
        closedOther: number;
        ratingSum: number;
        ratingCount: number;
      }
    >();
    filteredRequests.forEach((r) => {
      const key = r.facultyName || "Faculty";
      const entry = map.get(key) || {
        name: key,
        total: 0,
        completed: 0,
        active: 0,
        closedOther: 0,
        ratingSum: 0,
        ratingCount: 0,
      };
      entry.total += 1;
      if (r.status === "Completed") entry.completed += 1;
      else if (
        r.status === "Pending" ||
        r.status === "Approved" ||
        r.status === "Alternative Time Proposed"
      )
        entry.active += 1;
      else entry.closedOther += 1;

      if (r.feedback) {
        entry.ratingSum += r.feedback.rating;
        entry.ratingCount += 1;
      }
      map.set(key, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredRequests]);

  // Live top topics breakdown
  const topicBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    filteredRequests.forEach((r) => {
      const t = r.topic?.trim() || "General Consultation";
      counts.set(t, (counts.get(t) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filteredRequests]);

  // Live student engagement breakdown
  const studentBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; total: number; completed: number }>();
    filteredRequests.forEach((r) => {
      const key = r.studentName || "Student";
      const entry = map.get(key) || { name: key, total: 0, completed: 0 };
      entry.total += 1;
      if (r.status === "Completed") entry.completed += 1;
      map.set(key, entry);
    });
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [filteredRequests]);

  // SVG Donut chart geometry for Status Distribution
  const statusPalette: {
    key: keyof typeof countByStatus;
    color: string;
    barClass: string;
    dotClass: string;
  }[] = [
    { key: "Completed", color: "#14532D", barClass: "bg-[#14532D]", dotClass: "bg-[#14532D]" },
    { key: "Approved", color: "#10B981", barClass: "bg-emerald-500", dotClass: "bg-emerald-500" },
    { key: "Pending", color: "#F59E0B", barClass: "bg-amber-500", dotClass: "bg-amber-500" },
    {
      key: "Alternative Time Proposed",
      color: "#3B82F6",
      barClass: "bg-blue-500",
      dotClass: "bg-blue-500",
    },
    { key: "Declined", color: "#EF4444", barClass: "bg-red-500", dotClass: "bg-red-500" },
    { key: "Cancelled", color: "#94A3B8", barClass: "bg-slate-400", dotClass: "bg-slate-400" },
  ];

  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSegments = (() => {
    const total = filteredRequests.length;
    if (total === 0) return [];
    let cumulative = 0;
    return statusPalette
      .map((item) => {
        const count = countByStatus[item.key];
        const fraction = count / total;
        const dashLength = fraction * donutCircumference;
        const offset = -cumulative * donutCircumference;
        cumulative += fraction;
        return { ...item, count, dashLength, offset };
      })
      .filter((s) => s.count > 0);
  })();

  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const escapeHtml = (val: string) =>
    val
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const escapeCsvCell = (val: string | number) => {
    const s = String(val ?? "");
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const getFileDateStamp = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const handleExportExcel = () => {
    const generatedAt = new Date().toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

    const lines: string[] = [
      ["FacultyLink — Academic Support Activity Report"].map(escapeCsvCell).join(","),
      ["Generated", generatedAt].map(escapeCsvCell).join(","),
      ["Status Filter", statusFilter, "Faculty Filter", facultyFilter, "Student Filter", studentFilter]
        .map(escapeCsvCell)
        .join(","),
      [
        "Total Records",
        filteredRequests.length,
        "Average Feedback Rating",
        requestsWithFeedback.length > 0 ? `${averageRating} / 5 (${requestsWithFeedback.length} evaluations)` : "No feedback yet",
      ]
        .map(escapeCsvCell)
        .join(","),
      "",
      ["Status Breakdown", "Count"].map(escapeCsvCell).join(","),
      ...(Object.entries(countByStatus) as [string, number][]).map(([k, v]) =>
        [k, v].map(escapeCsvCell).join(",")
      ),
      "",
      [
        "Reference ID",
        "Student",
        "Topic",
        "Faculty",
        "Department",
        "Date",
        "Time",
        "Location",
        "Status",
        "Feedback Rating",
        "Feedback Comment",
        "Last Updated",
      ]
        .map(escapeCsvCell)
        .join(","),
      ...filteredRequests.map((req) =>
        [
          req.id,
          req.studentName,
          req.topic,
          req.facultyName,
          req.department,
          req.dateDisplay,
          req.timeDisplay,
          req.location,
          req.status,
          req.feedback ? `${req.feedback.rating}/5` : "",
          req.feedback ? req.feedback.comment : "",
          new Date(req.updatedAt).toLocaleString("en-US"),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    // UTF-8 BOM ensures Microsoft Excel opens accented characters & dashes cleanly
    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `FacultyLink-Report-${getFileDateStamp()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice(
      `Excel spreadsheet (FacultyLink-Report-${getFileDateStamp()}.csv) downloaded with ${filteredRequests.length} record${filteredRequests.length === 1 ? "" : "s"}.`
    );
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handlePrintOrPdf = (mode: "pdf" | "print") => {
    const generatedAt = new Date().toLocaleString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    const docTitle = `FacultyLink-Report-${getFileDateStamp()}`;

    const rowsHtml =
      filteredRequests.length === 0
        ? `<tr><td colspan="8" style="text-align:center;color:#6b7280;padding:18px;font-style:italic;">No consultation requests found for the selected filters.</td></tr>`
        : filteredRequests
            .map((req) => {
              const updatedText = new Date(req.updatedAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              });
              const ratingText = req.feedback ? `${req.feedback.rating}/5` : "—";
              return `<tr>
                <td style="font-weight:700;color:#111827;">${escapeHtml(req.id)}</td>
                <td>${escapeHtml(req.studentName)}</td>
                <td style="font-weight:600;">${escapeHtml(req.topic)}</td>
                <td>${escapeHtml(req.facultyName)}</td>
                <td>${escapeHtml(req.dateDisplay)}<br/><span style="color:#6b7280;font-size:10px;">${escapeHtml(req.timeDisplay)}</span></td>
                <td><span class="badge">${escapeHtml(req.status)}</span></td>
                <td style="text-align:center;">${escapeHtml(ratingText)}</td>
                <td style="text-align:right;color:#6b7280;">${escapeHtml(updatedText)}</td>
              </tr>`;
            })
            .join("");

    const statusRowsHtml = (Object.entries(countByStatus) as [string, number][])
      .map(
        ([label, count]) => `
        <div class="stat-pill">
          <span>${escapeHtml(label)}</span>
          <strong>${count}</strong>
        </div>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 28px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #14532D; padding-bottom: 14px; margin-bottom: 18px; }
    .brand-tag { font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: #14532D; text-transform: uppercase; }
    h1 { margin: 4px 0 4px; font-size: 22px; color: #0d381e; }
    .meta { color: #4b5563; font-size: 11px; text-align: right; line-height: 1.5; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .kpi-label { font-size: 10px; color: #6b7280; text-transform: uppercase; font-weight: 700; }
    .kpi-value { font-size: 20px; font-weight: 800; color: #14532D; margin-top: 2px; }
    .status-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 18px; }
    .stat-pill { display: flex; justify-content: space-between; border: 1px solid #e5e7eb; border-radius: 8px; padding: 6px 10px; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #4b5563; background: #f3f4f6; padding: 8px; border-bottom: 1px solid #d1d5db; }
    td { padding: 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; font-size: 11px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 10px; color: #6b7280; }
    @media print {
      body { margin: 12px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand-tag">CHMSU FacultyLink &bull; Academic Support Platform</div>
      <h1>Academic-Support Activity Report</h1>
      <div style="font-size:11px;color:#4b5563;">Filters: Status = <strong>${escapeHtml(statusFilter)}</strong> &bull; Faculty = <strong>${escapeHtml(facultyFilter)}</strong> &bull; Student = <strong>${escapeHtml(studentFilter)}</strong></div>
    </div>
    <div class="meta">
      <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      <div><strong>Total Records:</strong> ${filteredRequests.length}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Total Requests</div><div class="kpi-value">${filteredRequests.length}</div></div>
    <div class="kpi"><div class="kpi-label">Approved</div><div class="kpi-value">${countByStatus.Approved}</div></div>
    <div class="kpi"><div class="kpi-label">Completed</div><div class="kpi-value">${countByStatus.Completed}</div></div>
    <div class="kpi"><div class="kpi-label">Avg Feedback Rating</div><div class="kpi-value">${escapeHtml(averageRating)}</div></div>
  </div>

  <div class="status-grid">${statusRowsHtml}</div>

  <table>
    <thead>
      <tr>
        <th>Reference</th>
        <th>Student</th>
        <th>Topic</th>
        <th>Faculty</th>
        <th>Schedule</th>
        <th>Status</th>
        <th style="text-align:center;">Rating</th>
        <th style="text-align:right;">Updated</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="footer">
    <span>FacultyLink Administrator Report (private message contents excluded)</span>
    <span>${escapeHtml(docTitle)}</span>
  </div>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 200);
    };
  </script>
</body>
</html>`;

    const printWindow = window.open("", "_blank", "width=1024,height=760");
    if (!printWindow) {
      setExportNotice(
        "Pop-up blocked by your browser. Please allow pop-ups for localhost to print or save as PDF."
      );
      setTimeout(() => setExportNotice(null), 5000);
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    if (mode === "pdf") {
      setExportNotice(
        "Print dialog opened — select \"Save as PDF\" as the destination to save your PDF report."
      );
      setTimeout(() => setExportNotice(null), 5000);
    }
  };

  return (
    <AdminPortalShell activeKey="reports" crumbTitle="Reports">
      <div className="space-y-6">
        {/* Top Header Block with Export Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#14532D] uppercase mb-1">
              REPORTS
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Academic-support activity summaries
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Filter live consultation summaries from the database without exposing private message contents.
            </p>
          </div>

          {/* Export / Print Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-[#14532D] text-xs font-bold hover:bg-emerald-50 transition shadow-2xs"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handlePrintOrPdf("pdf")}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-800 text-xs font-bold hover:bg-gray-50 transition shadow-2xs"
            >
              <svg className="w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <span>Save as PDF</span>
            </button>

            <button
              type="button"
              onClick={() => handlePrintOrPdf("print")}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0d381e] text-white text-xs font-bold hover:bg-[#14532D] transition shadow-2xs"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
            {exportNotice}
          </div>
        )}

        {/* Dropdown Filters (Status, Faculty, Student) */}
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-48 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] shadow-2xs"
            >
              <option value="All">All</option>
              <option value="Approved">Approved</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
              <option value="Declined">Declined</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Alternative Time Proposed">
                Alternative Time Proposed
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Faculty
            </label>
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="w-52 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] shadow-2xs"
            >
              <option value="All">All Faculty</option>
              {facultyOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Student
            </label>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="w-52 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D] shadow-2xs"
            >
              <option value="All">All Students</option>
              {studentOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {(statusFilter !== "All" || facultyFilter !== "All" || studentFilter !== "All") && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("All");
                setFacultyFilter("All");
                setStudentFilter("All");
              }}
              className="cursor-pointer px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50 transition"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* 4 Live KPI Summary Cards (connected to MySQL users + consultations) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-900 leading-tight">
                {filteredRequests.length}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Consultations · <span className="text-[#14532D] font-bold">{completionRate}% done</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-900 leading-tight">
                {uniqueStudentsInReport}
                <span className="text-xs font-semibold text-gray-400 ml-1">
                  / {totalRegisteredStudents}
                </span>
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Students served
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-900 leading-tight">
                {uniqueFacultyInReport}
                <span className="text-xs font-semibold text-gray-400 ml-1">
                  / {totalApprovedFaculty}
                </span>
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Faculty active
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-2xs flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#D4A72C] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-900 leading-tight">
                {averageRating}
                {averageRatingNum !== null && (
                  <span className="text-xs font-semibold text-gray-400 ml-1">/ 5</span>
                )}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                {requestsWithFeedback.length} student rating{requestsWithFeedback.length === 1 ? "" : "s"}
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Visual Charts: Figure 1 (Status Donut + Bars) & Figure 2 (Feedback Distribution) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Card: Requests by status + SVG Donut Diagram (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Consultation status distribution
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Live proportion of consultation requests across every workflow stage
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#14532D] border border-emerald-200">
                {filteredRequests.length} total
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              {/* SVG Donut Chart */}
              <div className="sm:col-span-5 flex flex-col items-center justify-center">
                <div className="relative w-36 h-36">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r={donutRadius}
                      fill="transparent"
                      stroke="#F1F5F9"
                      strokeWidth="16"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="70"
                        cy="70"
                        r={donutRadius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={`${seg.dashLength} ${donutCircumference - seg.dashLength}`}
                        strokeDashoffset={seg.offset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-extrabold text-gray-900 leading-none">
                      {filteredRequests.length}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mt-1">
                      Requests
                    </span>
                  </div>
                </div>
              </div>

              {/* Color-coded Status Bars */}
              <div className="sm:col-span-7 space-y-3">
                {statusPalette.map((item) => {
                  const count = countByStatus[item.key];
                  const pct =
                    filteredRequests.length > 0
                      ? Math.round((count / filteredRequests.length) * 100)
                      : 0;
                  const widthPercent = (count / maxCount) * 100;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-gray-700">
                          <span className={`w-2.5 h-2.5 rounded-full ${item.dotClass}`} />
                          {item.key}
                        </span>
                        <span className="font-bold text-gray-900">
                          {count}{" "}
                          <span className="text-[10px] font-medium text-gray-400">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                        {count > 0 && (
                          <div
                            className={`${item.barClass} h-full rounded-full transition-all duration-300`}
                            style={{ width: `${Math.max(widthPercent, 8)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Card: Feedback summary + 1-5 Star Distribution Histogram (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs flex flex-col justify-between space-y-5">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Feedback &amp; rating breakdown
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Live evaluations submitted by students after completed sessions
              </p>

              <div className="flex items-end gap-3 mt-4">
                <div className="text-5xl font-extrabold text-[#14532D] tracking-tight leading-none">
                  {averageRating}
                </div>
                <div className="pb-1">
                  <div className="text-sm text-[#D4A72C] tracking-wide">
                    {averageRatingNum !== null
                      ? "★".repeat(Math.round(averageRatingNum)) +
                        "☆".repeat(5 - Math.round(averageRatingNum))
                      : "☆☆☆☆☆"}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {requestsWithFeedback.length > 0
                      ? `Across ${requestsWithFeedback.length} submitted evaluation${requestsWithFeedback.length === 1 ? "" : "s"}`
                      : "No student feedback submitted yet"}
                  </p>
                </div>
              </div>

              {/* 5-star to 1-star Distribution Bars */}
              <div className="space-y-2 mt-5">
                {ratingDistribution.map(({ star, count }) => {
                  const pct =
                    requestsWithFeedback.length > 0
                      ? Math.round((count / requestsWithFeedback.length) * 100)
                      : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs">
                      <span className="w-8 font-bold text-gray-700 text-right flex-shrink-0">
                        {star} ★
                      </span>
                      <div className="flex-1 bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        {count > 0 && (
                          <div
                            className="bg-[#D4A72C] h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(pct, 8)}%` }}
                          />
                        )}
                      </div>
                      <span className="w-12 text-[11px] text-gray-500 font-semibold text-right flex-shrink-0">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 text-[11px] text-gray-400">
              Live student evaluation metrics from MySQL
            </div>
          </div>
        </div>

        {/* Figure 3: Faculty Workload & Top Topics / Student Participation (Live MySQL Data) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Faculty Activity Chart (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Consultations by faculty
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Completed vs. active vs. declined/cancelled workload per faculty
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-semibold text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#14532D]" /> Completed
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400" /> Active
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-300" /> Closed
                </span>
              </div>
            </div>

            {facultyBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-6 text-center">
                No faculty consultation records for the selected filters.
              </p>
            ) : (
              <div className="space-y-3.5 pt-1">
                {facultyBreakdown.map((fac) => {
                  const maxFac = Math.max(...facultyBreakdown.map((f) => f.total), 1);
                  const totalWidth = (fac.total / maxFac) * 100;
                  const completedPct = fac.total > 0 ? (fac.completed / fac.total) * 100 : 0;
                  const activePct = fac.total > 0 ? (fac.active / fac.total) * 100 : 0;
                  const closedPct = fac.total > 0 ? (fac.closedOther / fac.total) * 100 : 0;
                  const avgFacRating =
                    fac.ratingCount > 0 ? (fac.ratingSum / fac.ratingCount).toFixed(1) : null;

                  return (
                    <div key={fac.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-gray-800 truncate">
                          {fac.name}
                        </span>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {avgFacRating && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-[#855d04] border border-[#D4A72C]/40">
                              ★ {avgFacRating}
                            </span>
                          )}
                          <span className="text-xs font-bold text-gray-900">
                            {fac.total} req{fac.total === 1 ? "" : "s"}
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
                        <div
                          className="h-full flex rounded-full overflow-hidden transition-all duration-300"
                          style={{ width: `${Math.max(totalWidth, 10)}%` }}
                        >
                          {fac.completed > 0 && (
                            <div
                              className="bg-[#14532D] h-full"
                              style={{ width: `${completedPct}%` }}
                              title={`Completed: ${fac.completed}`}
                            />
                          )}
                          {fac.active > 0 && (
                            <div
                              className="bg-amber-400 h-full"
                              style={{ width: `${activePct}%` }}
                              title={`Active (Pending/Approved/Proposed): ${fac.active}`}
                            />
                          )}
                          {fac.closedOther > 0 && (
                            <div
                              className="bg-slate-300 h-full"
                              style={{ width: `${closedPct}%` }}
                              title={`Declined/Cancelled: ${fac.closedOther}`}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Top Consultation Topics & Student Engagement (6 cols) */}
          <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Top requested topics &amp; student activity
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Most requested academic subjects and participating students from MySQL
              </p>
            </div>

            {topicBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-6 text-center">
                No topic or student activity for the selected filters.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Topic Horizontal Bars */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    By Subject / Topic
                  </div>
                  {topicBreakdown.map((item) => {
                    const maxTopic = Math.max(...topicBreakdown.map((t) => t.count), 1);
                    const pct = (item.count / maxTopic) * 100;
                    return (
                      <div key={item.topic} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-gray-800 truncate">
                            {item.topic}
                          </span>
                          <span className="font-bold text-[#14532D]">{item.count}</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(pct, 10)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Participating Students Chips */}
                {studentBreakdown.length > 0 && (
                  <div className="pt-3 border-t border-gray-100 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Participating Students
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {studentBreakdown.map((st) => (
                        <div
                          key={st.name}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs"
                        >
                          <span className="font-bold text-gray-800">{st.name}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-[#14532D]">
                            {st.total} total · {st.completed} done
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Requests Table Card (Connected to both Student & Faculty records) */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50/30">
                  <th className="py-4 px-5">REFERENCE</th>
                  <th className="py-4 px-5">STUDENT</th>
                  <th className="py-4 px-5">TOPIC</th>
                  <th className="py-4 px-5">FACULTY</th>
                  <th className="py-4 px-5">SCHEDULE</th>
                  <th className="py-4 px-5">STATUS</th>
                  <th className="py-4 px-5 text-center">RATING</th>
                  <th className="py-4 px-5 text-right">UPDATED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-8 text-center text-xs text-gray-500 italic"
                    >
                      No consultation requests found for this filter combination.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr
                      key={req.id}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="py-4 px-5 text-xs font-bold text-gray-900 whitespace-nowrap">
                        {req.id}
                      </td>
                      <td className="py-4 px-5 text-xs font-semibold text-gray-800 whitespace-nowrap">
                        {req.studentName}
                      </td>
                      <td className="py-4 px-5 text-xs font-medium text-gray-800">
                        {req.topic}
                      </td>
                      <td className="py-4 px-5 text-xs text-gray-600 whitespace-nowrap">
                        {req.facultyName}
                      </td>
                      <td className="py-4 px-5 text-xs text-gray-500 whitespace-nowrap">
                        <div>{req.dateDisplay}</div>
                        <div className="text-[10px] text-gray-400">{req.timeDisplay}</div>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${
                            req.status === "Approved"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : req.status === "Completed"
                              ? "bg-emerald-50 text-[#14532D] border-emerald-300"
                              : req.status === "Pending"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : req.status === "Alternative Time Proposed"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : req.status === "Declined"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-gray-100 text-gray-700 border-gray-200"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs text-center whitespace-nowrap">
                        {req.feedback ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-[#855d04] border border-[#D4A72C]/40 font-bold text-[11px]">
                            ★ {req.feedback.rating}/5
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-xs text-gray-400 text-right whitespace-nowrap">
                        {new Date(req.updatedAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminPortalShell>
  );
}
