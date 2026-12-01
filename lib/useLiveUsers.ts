"use client";

import { useState, useEffect, useCallback } from "react";
import type { PublicDbUser } from "@/app/api/users/route";
import type { Faculty } from "@/lib/facultyData";

export function toInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "US"
  );
}

/** Converts a live MySQL faculty account into a Faculty directory profile. */
export function dbUserToFacultyProfile(u: PublicDbUser): Faculty {
  const parsedSubjects = u.subjects
    ? u.subjects.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const parsedExpertise = u.expertise
    ? u.expertise.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const parsedQualifications = u.qualifications
    ? u.qualifications.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    id: u.id,
    name: u.name,
    title: "Faculty Member",
    department: u.department,
    college: u.department,
    email: u.email,
    officeLocation: "CHMSU Faculty Consultation Office",
    avatarInitials: toInitials(u.name),
    rating: 5.0,
    totalConsultations: 0,
    bio:
      u.bio ||
      `Registered faculty member in ${u.department} available for academic consultations and student mentorship.`,
    qualifications: parsedQualifications.length > 0 ? parsedQualifications : [u.department],
    subjects: parsedSubjects.length > 0 ? parsedSubjects : [u.department],
    expertise: parsedExpertise.length > 0 ? parsedExpertise : [u.department],
    availability: {
      status: "Available This Week",
      summary: "Check posted consultation schedule",
      days: [],
      timeOfDay: ["Morning", "Afternoon"],
    },
    consultationSlots: [],
  };
}

/**
 * Polls /api/users on mount, window focus, and every 5 seconds so any newly
 * registered student or faculty account in MySQL appears across the system in real time.
 */
export function useLiveUsers(pollIntervalMs = 15000) {
  const [dbUsers, setDbUsers] = useState<PublicDbUser[]>([]);
  const [isLiveDb, setIsLiveDb] = useState(false);

  const refreshUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setDbUsers(data.users as PublicDbUser[]);
        setIsLiveDb(true);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      void refreshUsers();
    }, 0);
    const onFocus = () => {
      void refreshUsers();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      void refreshUsers();
    }, pollIntervalMs);

    return () => {
      clearTimeout(initial);
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [refreshUsers, pollIntervalMs]);

  const toggleUserActive = useCallback(
    async (userId: string, nextStatus: "Active" | "Deactivated") => {
      // Optimistic update
      setDbUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
      );
      try {
        await fetch("/api/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: userId, status: nextStatus }),
        });
        await refreshUsers();
      } catch {
        await refreshUsers();
      }
    },
    [refreshUsers]
  );

  const updateFacultyApproval = useCallback(
    async (userId: string, patch: { isApproved?: boolean; isPublic?: boolean }) => {
      setDbUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                ...(typeof patch.isApproved === "boolean" ? { isApproved: patch.isApproved } : {}),
                ...(typeof patch.isPublic === "boolean" ? { isPublic: patch.isPublic } : {}),
              }
            : u
        )
      );
      try {
        await fetch("/api/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: userId, ...patch }),
        });
        await refreshUsers();
      } catch {
        await refreshUsers();
      }
    },
    [refreshUsers]
  );

  return { dbUsers, isLiveDb, refreshUsers, toggleUserActive, updateFacultyApproval };
}
