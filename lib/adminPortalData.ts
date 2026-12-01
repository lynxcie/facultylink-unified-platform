import {
  INITIAL_REQUESTS,
  saveStoredRequests,
  INITIAL_FACULTY_SLOTS,
  saveStoredFacultySlots,
  INITIAL_RESOURCES,
  saveStoredResources,
  INITIAL_ASSESSMENTS,
  saveStoredAssessments,
} from "./studentPortalData";

export interface ManagedDemoUser {
  id: string;
  name: string;
  email: string;
  role: "student" | "faculty" | "admin";
  status: "Active" | "Deactivated";
  initials: string;
}

export interface ManagedFacultyReview {
  id: string;
  name: string;
  department: string;
  initials: string;
  subjects: string[];
  reviewStatus: "Reviewed" | "Needs review";
  visibility: "Public" | "Hidden";
}

export const INITIAL_MANAGED_USERS: ManagedDemoUser[] = [
  {
    id: "usr-student-01",
    name: "Mika Santos",
    email: "student.demo@example.com",
    role: "student",
    status: "Active",
    initials: "MS",
  },
  {
    id: "dr-elena-villanueva",
    name: "Dr. Elena Villanueva",
    email: "faculty.demo@example.com",
    role: "faculty",
    status: "Active",
    initials: "EV",
  },
  {
    id: "prof-marco-dela-cruz",
    name: "Prof. Marco Dela Cruz",
    email: "marco.demo@example.com",
    role: "faculty",
    status: "Active",
    initials: "MD",
  },
  {
    id: "engr-liza-ramos",
    name: "Engr. Liza Ramos",
    email: "liza.demo@example.com",
    role: "faculty",
    status: "Active",
    initials: "LR",
  },
  {
    id: "usr-admin-01",
    name: "Alex Reyes",
    email: "admin.demo@example.com",
    role: "admin",
    status: "Active",
    initials: "AR",
  },
];

export const INITIAL_FACULTY_REVIEWS: ManagedFacultyReview[] = [
  {
    id: "dr-elena-villanueva",
    name: "Dr. Elena Villanueva",
    department: "Information Technology",
    initials: "EV",
    subjects: ["Web Development", "Database Systems"],
    reviewStatus: "Reviewed",
    visibility: "Public",
  },
  {
    id: "prof-marco-dela-cruz",
    name: "Prof. Marco Dela Cruz",
    department: "Mathematics and Natural Sciences",
    initials: "MD",
    subjects: ["Statistics", "Calculus"],
    reviewStatus: "Reviewed",
    visibility: "Public",
  },
  {
    id: "engr-liza-ramos",
    name: "Engr. Liza Ramos",
    department: "Engineering and Technology",
    initials: "LR",
    subjects: ["Computer Networks", "Cybersecurity Fundamentals"],
    reviewStatus: "Needs review",
    visibility: "Public",
  },
];

const USERS_STORAGE_KEY = "facultylink_admin_managed_users";
const REVIEWS_STORAGE_KEY = "facultylink_admin_faculty_reviews";

let cachedUsers: ManagedDemoUser[] | null = null;
const userListeners = new Set<() => void>();

let cachedReviews: ManagedFacultyReview[] | null = null;
const reviewListeners = new Set<() => void>();

export function getStoredManagedUsers(): ManagedDemoUser[] {
  if (typeof window === "undefined") return INITIAL_MANAGED_USERS;
  if (!cachedUsers) {
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      cachedUsers = raw ? (JSON.parse(raw) as ManagedDemoUser[]) : INITIAL_MANAGED_USERS;
    } catch {
      cachedUsers = INITIAL_MANAGED_USERS;
    }
  }
  return cachedUsers;
}

export function subscribeManagedUsers(callback: () => void): () => void {
  userListeners.add(callback);
  return () => {
    userListeners.delete(callback);
  };
}

export function getServerManagedUsersSnapshot(): ManagedDemoUser[] {
  return INITIAL_MANAGED_USERS;
}

export function saveStoredManagedUsers(users: ManagedDemoUser[]): void {
  cachedUsers = [...users];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(cachedUsers));
    } catch {
      // ignore
    }
  }
  userListeners.forEach((cb) => cb());
}

export function getStoredFacultyReviews(): ManagedFacultyReview[] {
  if (typeof window === "undefined") return INITIAL_FACULTY_REVIEWS;
  if (!cachedReviews) {
    try {
      const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
      cachedReviews = raw ? (JSON.parse(raw) as ManagedFacultyReview[]) : INITIAL_FACULTY_REVIEWS;
    } catch {
      cachedReviews = INITIAL_FACULTY_REVIEWS;
    }
  }
  return cachedReviews;
}

export function subscribeFacultyReviews(callback: () => void): () => void {
  reviewListeners.add(callback);
  return () => {
    reviewListeners.delete(callback);
  };
}

export function getServerFacultyReviewsSnapshot(): ManagedFacultyReview[] {
  return INITIAL_FACULTY_REVIEWS;
}

export function saveStoredFacultyReviews(reviews: ManagedFacultyReview[]): void {
  cachedReviews = [...reviews];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(cachedReviews));
    } catch {
      // ignore
    }
  }
  reviewListeners.forEach((cb) => cb());
}

export function resetAllDemoData(): void {
  saveStoredManagedUsers(INITIAL_MANAGED_USERS);
  saveStoredFacultyReviews(INITIAL_FACULTY_REVIEWS);
  saveStoredRequests(INITIAL_REQUESTS);
  saveStoredFacultySlots(INITIAL_FACULTY_SLOTS);
  saveStoredResources(INITIAL_RESOURCES);
  saveStoredAssessments(INITIAL_ASSESSMENTS);
}
