export interface AcademicSupportRequest {
  id: string;
  topic: string;
  description: string;
  facultyId: string;
  facultyName: string;
  department: string;
  status:
    | "Pending"
    | "Approved"
    | "Declined"
    | "Alternative Time Proposed"
    | "Completed"
    | "Cancelled";
  date: string;
  time: string;
  updated: string;
  location: string;
  facultyInitials: string;
  feedback?: {
    rating: number;
    comment: string;
    submittedAt: string;
  };
}

export interface ChatMessage {
  id: string;
  sender: "student" | "faculty";
  senderName: string;
  text: string;
  time: string;
}

export interface RequestConversation {
  id: string;
  requestId: string;
  requestTopic: string;
  facultyId: string;
  facultyName: string;
  facultyInitials: string;
  department: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface LearningResource {
  id: string;
  type: "Reference link" | "Notes" | "Document";
  title: string;
  description: string;
  subject: string;
  facultyAuthor: string;
  url: string;
  status?: "Published" | "Draft";
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface LearningAssessment {
  id: string;
  subject: string;
  title: string;
  description: string;
  facultyAuthor: string;
  questionCount: number;
  status: "pending" | "completed";
  score?: string;
  questions: AssessmentQuestion[];
}

export const INITIAL_REQUESTS: AcademicSupportRequest[] = [
  {
    id: "REQ-1041",
    topic: "Database normalization",
    description: "I need help reviewing normal forms before our project consultation.",
    facultyId: "dr-elena-villanueva",
    facultyName: "Dr. Elena Villanueva",
    department: "Information Technology",
    status: "Approved",
    date: "Oct 26, 2026",
    time: "9:00 AM – 10:00 AM",
    updated: "Oct 19, 9:14 AM",
    location: "IT Innovation Lab, Room 204",
    facultyInitials: "EV",
  },
  {
    id: "REQ-1028",
    topic: "Interpreting confidence intervals",
    description: "Clarification for a research methods activity.",
    facultyId: "prof-marco-dela-cruz",
    facultyName: "Prof. Marco Dela Cruz",
    department: "Mathematics and Natural Sciences",
    status: "Completed",
    date: "Oct 23, 2026",
    time: "1:30 PM – 2:30 PM",
    updated: "Oct 12, 9:14 AM",
    location: "CAS Faculty Wing, Room 302",
    facultyInitials: "MD",
    feedback: {
      rating: 5,
      comment: "The examples made the topic much clearer.",
      submittedAt: "Oct 13, 9:14 AM",
    },
  },
];

export const INITIAL_CONVERSATIONS: RequestConversation[] = [
  {
    id: "conv-1041",
    requestId: "REQ-1041",
    requestTopic: "Database normalization",
    facultyId: "dr-elena-villanueva",
    facultyName: "Dr. Elena Villanueva",
    facultyInitials: "EV",
    department: "Information Technology",
    lastMessage: "Great. Please bring the functional dependencies too, and we can review both.",
    lastTime: "Oct 19, 9:14 AM",
    unreadCount: 0,
    messages: [
      {
        id: "msg-1",
        sender: "student",
        senderName: "Mika Santos",
        text: "Good day, I have prepared my sample schema for review.",
        time: "Oct 19, 9:14 AM",
      },
      {
        id: "msg-2",
        sender: "faculty",
        senderName: "Dr. Elena Villanueva",
        text: "Great. Please bring the functional dependencies too, and we can review both.",
        time: "Oct 19, 9:14 AM",
      },
    ],
  },
  {
    id: "conv-1028",
    requestId: "REQ-1028",
    requestTopic: "Interpreting confidence intervals",
    facultyId: "prof-marco-dela-cruz",
    facultyName: "Prof. Marco Dela Cruz",
    facultyInitials: "MD",
    department: "Mathematics and Natural Sciences",
    lastMessage: "Your revised interpretation for the confidence interval looks accurate now.",
    lastTime: "Oct 12, 9:14 AM",
    unreadCount: 0,
    messages: [
      {
        id: "msg-3",
        sender: "student",
        senderName: "Mika Santos",
        text: "Hello Prof. Marco, I was having difficulty formulating the interpretation statement for question 3.",
        time: "Oct 12, 9:00 AM",
      },
      {
        id: "msg-4",
        sender: "faculty",
        senderName: "Prof. Marco Dela Cruz",
        text: "Your revised interpretation for the confidence interval looks accurate now.",
        time: "Oct 12, 9:14 AM",
      },
    ],
  },
];

export const INITIAL_RESOURCES: LearningResource[] = [
  {
    id: "res-1",
    type: "Reference link",
    title: "Normalization Quick Guide",
    description: "A concise reference for first, second, and third normal forms.",
    subject: "Database Systems",
    facultyAuthor: "Dr. Elena Villanueva",
    url: "https://en.wikipedia.org/wiki/Database_normalization",
    status: "Published",
  },
  {
    id: "res-2",
    type: "Notes",
    title: "Confidence Interval Practice Notes",
    description: "Worked examples for interpreting confidence intervals.",
    subject: "Statistics",
    facultyAuthor: "Prof. Marco Dela Cruz",
    url: "https://www.khanacademy.org/math/statistics-probability/confidence-intervals-one-mean",
    status: "Published",
  },
];

export const INITIAL_ASSESSMENTS: LearningAssessment[] = [
  {
    id: "as-1",
    subject: "Database Systems",
    title: "Database Foundations Check",
    description: "A short knowledge check covering keys and normalization.",
    facultyAuthor: "Dr. Elena Villanueva",
    questionCount: 2,
    status: "pending",
    questions: [
      {
        id: "q1",
        question: "Which of the following is true for First Normal Form (1NF)?",
        options: [
          "All column values must be atomic with no repeating groups",
          "There must be no transitive functional dependencies",
          "Every determinant must be a candidate key",
        ],
        correctAnswer: 0,
      },
      {
        id: "q2",
        question: "A relation in 2NF removes which type of dependency?",
        options: [
          "Transitive dependency",
          "Partial dependency on candidate key",
          "Multi-valued dependency",
        ],
        correctAnswer: 1,
      },
    ],
  },
  {
    id: "as-2",
    subject: "Statistics",
    title: "Statistics Interpretation Check",
    description: "Practice interpreting common statistical statements.",
    facultyAuthor: "Prof. Marco Dela Cruz",
    questionCount: 1,
    status: "pending",
    questions: [
      {
        id: "q3",
        question: "In standard statistical testing, what does a 95% Confidence Interval communicate?",
        options: [
          "95% of calculated intervals across repeated samples are expected to contain the true population parameter",
          "There is a 95% chance that the raw sample values are strictly within the range",
          "The true mean has a 95% chance of equal distribution",
        ],
        correctAnswer: 0,
      },
    ],
  },
];

const REQ_STORAGE_KEY = "facultylink_student_requests";
const CONV_STORAGE_KEY = "facultylink_student_conversations";
const ASSESS_STORAGE_KEY = "facultylink_student_assessments";
const RES_STORAGE_KEY = "facultylink_student_resources";
const SLOTS_STORAGE_KEY = "facultylink_faculty_slots";

export interface StudentAssessmentAttempt {
  score: string;
  completedAt: string;
}

export interface AssessmentSubmissionRecord {
  id: string;
  studentId: string;
  studentName: string;
  assessmentId: string;
  assessmentTitle: string;
  facultyAuthor: string;
  score: string;
  completedAt: string;
}

const SUBMISSIONS_STORAGE_KEY = "facultylink_assessment_submissions";

export function getAssessmentSubmissions(): AssessmentSubmissionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AssessmentSubmissionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAssessmentSubmission(record: Omit<AssessmentSubmissionRecord, "id" | "completedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getAssessmentSubmissions();
    const entry: AssessmentSubmissionRecord = {
      ...record,
      id: `sub-${Date.now()}`,
      completedAt: new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    };
    const updated = [
      entry,
      ...existing.filter(
        (s) => !(s.studentId === record.studentId && s.assessmentId === record.assessmentId)
      ),
    ];
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function getStudentAssessmentAttempts(
  studentId: string
): Record<string, StudentAssessmentAttempt> {
  if (typeof window === "undefined" || !studentId) return {};
  try {
    const raw = localStorage.getItem(`facultylink_attempts_${studentId}`);
    return raw ? (JSON.parse(raw) as Record<string, StudentAssessmentAttempt>) : {};
  } catch {
    return {};
  }
}

export function saveStudentAssessmentAttempt(
  studentId: string,
  assessmentId: string,
  score: string
): Record<string, StudentAssessmentAttempt> {
  const existing = getStudentAssessmentAttempts(studentId);
  const next: Record<string, StudentAssessmentAttempt> = {
    ...existing,
    [assessmentId]: {
      score,
      completedAt: new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    },
  };
  if (typeof window !== "undefined" && studentId) {
    try {
      localStorage.setItem(`facultylink_attempts_${studentId}`, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export interface FacultyAvailabilitySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: "Available" | "Booked";
  bookedBy?: string;
  bookedRequestId?: string;
}

export const INITIAL_FACULTY_SLOTS: FacultyAvailabilitySlot[] = [
  {
    id: "slot-1",
    date: "Oct 22, 2026",
    startTime: "9:00 AM",
    endTime: "10:00 AM",
    status: "Available",
  },
  {
    id: "slot-2",
    date: "Oct 24, 2026",
    startTime: "1:30 PM",
    endTime: "2:30 PM",
    status: "Available",
  },
  {
    id: "slot-3",
    date: "Oct 26, 2026",
    startTime: "9:00 AM",
    endTime: "10:00 AM",
    status: "Booked",
    bookedBy: "Mika Santos",
    bookedRequestId: "REQ-1041",
  },
];

// Cached snapshots for useSyncExternalStore
let cachedRequests: AcademicSupportRequest[] | null = null;
const requestListeners = new Set<() => void>();

let cachedConversations: RequestConversation[] | null = null;
const conversationListeners = new Set<() => void>();

let cachedAssessments: LearningAssessment[] | null = null;
const assessmentListeners = new Set<() => void>();

let cachedResources: LearningResource[] | null = null;
const resourceListeners = new Set<() => void>();

let cachedFacultySlots: FacultyAvailabilitySlot[] | null = null;
const slotListeners = new Set<() => void>();

export function getStoredRequests(): AcademicSupportRequest[] {
  if (typeof window === "undefined") return INITIAL_REQUESTS;
  if (!cachedRequests) {
    try {
      const raw = localStorage.getItem(REQ_STORAGE_KEY);
      cachedRequests = raw ? (JSON.parse(raw) as AcademicSupportRequest[]) : INITIAL_REQUESTS;
    } catch {
      cachedRequests = INITIAL_REQUESTS;
    }
  }
  return cachedRequests;
}

export function subscribeRequests(callback: () => void): () => void {
  requestListeners.add(callback);
  return () => {
    requestListeners.delete(callback);
  };
}

export function getServerRequestsSnapshot(): AcademicSupportRequest[] {
  return INITIAL_REQUESTS;
}

export function saveStoredRequests(requests: AcademicSupportRequest[]): void {
  cachedRequests = [...requests];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(REQ_STORAGE_KEY, JSON.stringify(cachedRequests));
    } catch {
      // ignore
    }
  }
  requestListeners.forEach((cb) => cb());
}

export function getStoredConversations(): RequestConversation[] {
  if (typeof window === "undefined") return INITIAL_CONVERSATIONS;
  if (!cachedConversations) {
    try {
      const raw = localStorage.getItem(CONV_STORAGE_KEY);
      cachedConversations = raw ? (JSON.parse(raw) as RequestConversation[]) : INITIAL_CONVERSATIONS;
    } catch {
      cachedConversations = INITIAL_CONVERSATIONS;
    }
  }
  return cachedConversations;
}

export function subscribeConversations(callback: () => void): () => void {
  conversationListeners.add(callback);
  return () => {
    conversationListeners.delete(callback);
  };
}

export function getServerConversationsSnapshot(): RequestConversation[] {
  return INITIAL_CONVERSATIONS;
}

export function saveStoredConversations(convs: RequestConversation[]): void {
  cachedConversations = [...convs];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CONV_STORAGE_KEY, JSON.stringify(cachedConversations));
    } catch {
      // ignore
    }
  }
  conversationListeners.forEach((cb) => cb());
}

export function getStoredAssessments(): LearningAssessment[] {
  if (typeof window === "undefined") return INITIAL_ASSESSMENTS;
  if (!cachedAssessments) {
    try {
      const raw = localStorage.getItem(ASSESS_STORAGE_KEY);
      cachedAssessments = raw ? (JSON.parse(raw) as LearningAssessment[]) : INITIAL_ASSESSMENTS;
    } catch {
      cachedAssessments = INITIAL_ASSESSMENTS;
    }
  }
  return cachedAssessments;
}

export function subscribeAssessments(callback: () => void): () => void {
  assessmentListeners.add(callback);
  return () => {
    assessmentListeners.delete(callback);
  };
}

export function getServerAssessmentsSnapshot(): LearningAssessment[] {
  return INITIAL_ASSESSMENTS;
}

export function saveStoredAssessments(assessments: LearningAssessment[]): void {
  cachedAssessments = [...assessments];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(ASSESS_STORAGE_KEY, JSON.stringify(cachedAssessments));
    } catch {
      // ignore
    }
  }
  assessmentListeners.forEach((cb) => cb());
}

export function getStoredResources(): LearningResource[] {
  if (typeof window === "undefined") return INITIAL_RESOURCES;
  if (!cachedResources) {
    try {
      const raw = localStorage.getItem(RES_STORAGE_KEY);
      cachedResources = raw ? (JSON.parse(raw) as LearningResource[]) : INITIAL_RESOURCES;
    } catch {
      cachedResources = INITIAL_RESOURCES;
    }
  }
  return cachedResources;
}

export function subscribeResources(callback: () => void): () => void {
  resourceListeners.add(callback);
  return () => {
    resourceListeners.delete(callback);
  };
}

export function getServerResourcesSnapshot(): LearningResource[] {
  return INITIAL_RESOURCES;
}

export function saveStoredResources(resources: LearningResource[]): void {
  cachedResources = [...resources];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(RES_STORAGE_KEY, JSON.stringify(cachedResources));
    } catch {
      // ignore
    }
  }
  resourceListeners.forEach((cb) => cb());
}

export function getStoredFacultySlots(): FacultyAvailabilitySlot[] {
  if (typeof window === "undefined") return INITIAL_FACULTY_SLOTS;
  if (!cachedFacultySlots) {
    try {
      const raw = localStorage.getItem(SLOTS_STORAGE_KEY);
      cachedFacultySlots = raw ? (JSON.parse(raw) as FacultyAvailabilitySlot[]) : INITIAL_FACULTY_SLOTS;
    } catch {
      cachedFacultySlots = INITIAL_FACULTY_SLOTS;
    }
  }
  return cachedFacultySlots;
}

export function subscribeFacultySlots(callback: () => void): () => void {
  slotListeners.add(callback);
  return () => {
    slotListeners.delete(callback);
  };
}

export function getServerFacultySlotsSnapshot(): FacultyAvailabilitySlot[] {
  return INITIAL_FACULTY_SLOTS;
}

export function saveStoredFacultySlots(slots: FacultyAvailabilitySlot[]): void {
  cachedFacultySlots = [...slots];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SLOTS_STORAGE_KEY, JSON.stringify(cachedFacultySlots));
    } catch {
      // ignore
    }
  }
  slotListeners.forEach((cb) => cb());
}



