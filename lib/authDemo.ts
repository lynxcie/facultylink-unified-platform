import { PRESET_DEMO_USERS } from "./presetUsers";
import type { DemoUser } from "./presetUsers";

export { PRESET_DEMO_USERS };
export type { DemoUser };

const STORAGE_KEY = "facultylink_demo_user";
const REGISTERED_ACCOUNTS_KEY = "facultylink_registered_accounts";
const listeners = new Set<() => void>();

export interface RegisteredAccount extends DemoUser {
  passwordHash?: string;
  passwordSalt?: string;
  registeredAt?: string;
  isVerified?: boolean;
  verificationCode?: string;
}

export function getStoredRegisteredAccounts(): RegisteredAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(REGISTERED_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as RegisteredAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveRegisteredAccount(account: RegisteredAccount): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getStoredRegisteredAccounts();
    const updated = [account, ...existing.filter((a) => a.email.toLowerCase() !== account.email.toLowerCase() && a.idNumber !== account.idNumber)];
    localStorage.setItem(REGISTERED_ACCOUNTS_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

const normalizeId = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Finds an existing account that conflicts with the given email or ID number.
 * Checks registered accounts and the built-in demo users.
 * An unverified registration with the SAME email AND ID is not treated as a
 * conflict, so a student can retry if they never completed email verification.
 */
export function findDuplicateAccount(
  email: string,
  idNumber: string
): { emailTaken: boolean; idTaken: boolean } {
  const e = email.trim().toLowerCase();
  const id = normalizeId(idNumber);
  const pool: RegisteredAccount[] = [
    ...Object.values(PRESET_DEMO_USERS),
    ...getStoredRegisteredAccounts(),
  ];
  let emailTaken = false;
  let idTaken = false;
  for (const a of pool) {
    const sameEmail = a.email.toLowerCase() === e;
    const sameId = id !== "" && normalizeId(a.idNumber) === id;
    if (!sameEmail && !sameId) continue;
    const retryOwnUnverified = sameEmail && sameId && a.isVerified === false;
    if (retryOwnUnverified) continue;
    if (sameEmail) emailTaken = true;
    if (sameId) idTaken = true;
  }
  return { emailTaken, idTaken };
}

export function verifyAccountCode(email: string, code: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const accounts = getStoredRegisteredAccounts();
    const index = accounts.findIndex((a) => a.email.toLowerCase() === email.toLowerCase());
    if (index === -1) return false;
    const acc = accounts[index];
    if (acc.verificationCode && acc.verificationCode !== code.trim()) {
      return false;
    }
    acc.isVerified = true;
    accounts[index] = acc;
    localStorage.setItem(REGISTERED_ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

export function findRegisteredAccount(emailOrId: string): RegisteredAccount | undefined {
  const accounts = getStoredRegisteredAccounts();
  const query = emailOrId.trim().toLowerCase();
  return accounts.find(
    (a) =>
      a.email.toLowerCase() === query ||
      a.idNumber.toLowerCase() === query ||
      (a.email.includes("@") && a.email.split("@")[0].toLowerCase() === query)
  );
}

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

/**
 * Server snapshot function with a stable return value for SSR / static generation.
 */
export function getServerDemoUserSnapshot(): null {
  return null;
}

/**
 * Direct reader that leverages the cached snapshot.
 */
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

/**
 * Updates the user in-memory snapshot and sessionStorage, notifying all subscribers.
 */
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

/**
 * Clears the user in-memory snapshot and sessionStorage, notifying all subscribers.
 */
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


