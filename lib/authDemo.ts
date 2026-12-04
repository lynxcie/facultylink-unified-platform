/** Shared type for the signed-in user stored for the current browser tab (sessionStorage). */
export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: "student" | "faculty" | "admin";
  idNumber: string;
  department: string;
}

const STORAGE_KEY = "facultylink_demo_user";
const listeners = new Set<() => void>();

// In-memory cache to guarantee referential stability for useSyncExternalStore
let cachedSnapshot: DemoUser | null = null;
let isInitialized = false;

function readStorageSnapshot(): DemoUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}

/**
 * Returns a referentially stable cached snapshot.
 * React's useSyncExternalStore requires getSnapshot to return the exact same object
 * reference unless the underlying data has genuinely changed, avoiding infinite loops.
 */
export function getDemoUserSnapshot(): DemoUser | null {
  if (typeof window === "undefined") return null;
  if (!isInitialized) {
    cachedSnapshot = readStorageSnapshot();
    isInitialized = true;
  }
  return cachedSnapshot;
}

/** Server snapshot function with a stable return value for SSR / static generation. */
export function getServerDemoUserSnapshot(): null {
  return null;
}

/** Direct reader that leverages the cached snapshot. */
export function getStoredDemoUser(): DemoUser | null {
  return getDemoUserSnapshot();
}

/**
 * Subscribes React components to changes in the active tab's user session.
 * Uses sessionStorage so Student, Faculty, and Admin tabs can stay signed in independently.
 */
export function subscribeDemoUser(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/** Updates the user in-memory snapshot and sessionStorage, notifying all subscribers. */
export function saveDemoUser(user: DemoUser): void {
  cachedSnapshot = { ...user };
  isInitialized = true;

  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cachedSnapshot));
    } catch {
      // ignore
    }
  }

  listeners.forEach((callback) => callback());
}

/** Clears the user in-memory snapshot and sessionStorage, notifying all subscribers. */
export function clearDemoUser(): void {
  cachedSnapshot = null;
  isInitialized = true;

  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  listeners.forEach((callback) => callback());
}

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
