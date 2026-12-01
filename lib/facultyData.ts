export interface ConsultationSlot {
  id: string;
  day: string;
  date: string;
  time: string;
  type: "In-Person (Faculty Office)" | "Online (Virtual Consultation Room)";
  status: "open" | "reserved";
  roomNumber?: string;
}

export interface Faculty {
  id: string;
  name: string;
  title: string;
  department: string;
  college: string;
  email: string;
  officeLocation: string;
  avatarInitials: string;
  rating: number;
  totalConsultations: number;
  bio: string;
  qualifications: string[];
  subjects: string[];
  expertise: string[];
  availability: {
    status: "Available Today" | "Available This Week" | "Limited Slots";
    summary: string;
    days: string[];
    timeOfDay: ("Morning" | "Afternoon")[];
  };
  consultationSlots: ConsultationSlot[];
}

export const FACULTY_DATA: Faculty[] = [
  {
    id: "dr-elena-villanueva",
    name: "Dr. Elena Villanueva",
    title: "Associate Professor",
    department: "Information Technology",
    college: "College of Computer Studies",
    email: "e.villanueva@chmsu.edu.ph",
    officeLocation: "IT Innovation Lab, Room 204",
    avatarInitials: "EV",
    rating: 4.9,
    totalConsultations: 128,
    bio: "An educator focused on practical software development, inclusive interface design, and project-based learning.",
    qualifications: [
      "Ph.D. in Information Technology — De La Salle University",
      "M.S. in Computer Science — University of the Philippines Diliman",
      "B.S. in Information Technology (Cum Laude) — CHMSU",
      "Certified Database Administrator (PostgreSQL)",
    ],
    subjects: [
      "Web Development",
      "Database Systems",
    ],
    expertise: [
      "React",
      "Data Modeling",
      "Human-Computer Interaction",
    ],
    availability: {
      status: "Available Today",
      summary: "Monday & Wednesday, 9:00 AM – 3:30 PM",
      days: ["Monday", "Wednesday"],
      timeOfDay: ["Morning", "Afternoon"],
    },
    consultationSlots: [
      {
        id: "slot-ev-1",
        day: "Monday",
        date: "Oct 26, 2026",
        time: "9:00 AM – 10:00 AM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 204",
      },
      {
        id: "slot-ev-2",
        day: "Wednesday",
        date: "Oct 28, 2026",
        time: "1:30 PM – 2:30 PM",
        type: "Online (Virtual Consultation Room)",
        status: "open",
      },
      {
        id: "slot-ev-3",
        day: "Friday",
        date: "Oct 30, 2026",
        time: "10:00 AM – 11:00 AM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 204",
      },
    ],
  },
  {
    id: "prof-marco-dela-cruz",
    name: "Prof. Marco Dela Cruz",
    title: "Associate Professor",
    department: "Mathematics and Natural Sciences",
    college: "College of Arts and Sciences",
    email: "m.delacruz@chmsu.edu.ph",
    officeLocation: "CAS Faculty Wing, Room 302",
    avatarInitials: "MD",
    rating: 4.8,
    totalConsultations: 115,
    bio: "A mathematics faculty member who helps learners connect quantitative methods with research and everyday decisions.",
    qualifications: [
      "M.S. in Applied Mathematics — University of Santo Tomas",
      "B.S. in Mathematics — University of the Philippines Visayas",
      "Certified Data Analyst (R & Python)",
    ],
    subjects: [
      "Statistics",
      "Calculus",
    ],
    expertise: [
      "Applied Statistics",
      "Research Methods",
      "Data Interpretation",
    ],
    availability: {
      status: "Available This Week",
      summary: "Tuesday & Thursday, 1:00 PM – 4:00 PM",
      days: ["Tuesday", "Thursday"],
      timeOfDay: ["Afternoon"],
    },
    consultationSlots: [
      {
        id: "slot-md-1",
        day: "Tuesday",
        date: "Oct 27, 2026",
        time: "1:30 PM – 2:30 PM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 302",
      },
      {
        id: "slot-md-2",
        day: "Thursday",
        date: "Oct 29, 2026",
        time: "2:00 PM – 3:00 PM",
        type: "Online (Virtual Consultation Room)",
        status: "open",
      },
    ],
  },
  {
    id: "engr-liza-ramos",
    name: "Engr. Liza Ramos",
    title: "Assistant Professor",
    department: "Engineering and Technology",
    college: "College of Engineering",
    email: "l.ramos@chmsu.edu.ph",
    officeLocation: "Engineering Complex, Room 118",
    avatarInitials: "LR",
    rating: 4.9,
    totalConsultations: 94,
    bio: "An engineering educator specializing in foundational networking, secure system design, and laboratory instruction.",
    qualifications: [
      "M.Eng. in Electronics & Communications — Mapúa University",
      "B.S. in Computer Engineering — CHMSU",
      "Cisco Certified Network Associate (CCNA)",
    ],
    subjects: [
      "Computer Networks",
      "Cybersecurity Fundamentals",
    ],
    expertise: [
      "Network Design",
      "Systems Administration",
      "Laboratory Instruction",
    ],
    availability: {
      status: "Available Today",
      summary: "Monday & Friday, 8:30 AM – 11:30 AM",
      days: ["Monday", "Friday"],
      timeOfDay: ["Morning"],
    },
    consultationSlots: [
      {
        id: "slot-lr-1",
        day: "Monday",
        date: "Oct 26, 2026",
        time: "8:30 AM – 9:30 AM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 118",
      },
      {
        id: "slot-lr-2",
        day: "Friday",
        date: "Oct 30, 2026",
        time: "10:00 AM – 11:00 AM",
        type: "Online (Virtual Consultation Room)",
        status: "open",
      },
    ],
  },
  {
    id: "dr-elena-santos",
    name: "Dr. Elena Santos",
    title: "Professor & Department Chair",
    department: "Computer Science",
    college: "College of Computer Studies",
    email: "e.santos@chmsu.edu.ph",
    officeLocation: "CCS Faculty Center, Room 204",
    avatarInitials: "ES",
    rating: 4.9,
    totalConsultations: 142,
    bio: "Dr. Elena Santos is a senior professor specializing in Algorithm Design, Computational Complexity, and Data Structures. Passionate about helping students bridge theoretical mathematical concepts with practical software implementation.",
    qualifications: [
      "Ph.D. in Computer Science — University of the Philippines Diliman",
      "M.S. in Information Technology — De La Salle University",
      "B.S. in Computer Science — CHMSU",
    ],
    subjects: [
      "Data Structures & Algorithms",
      "Discrete Mathematics",
    ],
    expertise: [
      "Algorithm Optimization",
      "Recursive Data Structures",
      "Dynamic Programming",
    ],
    availability: {
      status: "Available Today",
      summary: "Monday & Wednesday, 9:00 AM – 3:30 PM",
      days: ["Monday", "Wednesday"],
      timeOfDay: ["Morning", "Afternoon"],
    },
    consultationSlots: [
      {
        id: "slot-es-1",
        day: "Monday",
        date: "Oct 26, 2026",
        time: "09:30 AM – 10:30 AM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 204",
      },
      {
        id: "slot-es-2",
        day: "Wednesday",
        date: "Oct 28, 2026",
        time: "02:00 PM – 03:00 PM",
        type: "Online (Virtual Consultation Room)",
        status: "open",
      },
    ],
  },
  {
    id: "dr-clara-mendoza",
    name: "Dr. Clara Mendoza",
    title: "Associate Professor",
    department: "Computer Science",
    college: "College of Computer Studies",
    email: "c.mendoza@chmsu.edu.ph",
    officeLocation: "CCS Research Wing, Room 312",
    avatarInitials: "CM",
    rating: 5.0,
    totalConsultations: 165,
    bio: "Leads departmental research in Artificial Intelligence, Machine Learning, and Intelligent Tutoring Systems. Provides intensive academic support for data science and capstone advising.",
    qualifications: [
      "Ph.D. in Computer Science (AI) — Nanyang Technological University",
      "M.S. in Applied Mathematics — UST",
    ],
    subjects: [
      "Artificial Intelligence",
      "Software Engineering",
    ],
    expertise: [
      "Predictive Modeling",
      "Machine Learning",
      "Research Methodology",
    ],
    availability: {
      status: "Available This Week",
      summary: "Tuesday & Thursday, 10:00 AM – 1:00 PM",
      days: ["Tuesday", "Thursday"],
      timeOfDay: ["Morning"],
    },
    consultationSlots: [
      {
        id: "slot-cm-1",
        day: "Tuesday",
        date: "Oct 27, 2026",
        time: "10:00 AM – 11:00 AM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 312",
      },
    ],
  },
  {
    id: "prof-benjamin-torres",
    name: "Prof. Benjamin Torres",
    title: "Assistant Professor",
    department: "Computer Science",
    college: "College of Computer Studies",
    email: "b.torres@chmsu.edu.ph",
    officeLocation: "Software Engineering Studio, Room 210",
    avatarInitials: "BT",
    rating: 4.8,
    totalConsultations: 76,
    bio: "Coordinates student internships and teaches Software Engineering, Requirements Analysis, and Agile Methodologies. Provides feedback on code reviews and Git workflows.",
    qualifications: [
      "M.S. in Information Systems — Mapúa University",
      "B.S. in Computer Science — CHMSU",
    ],
    subjects: [
      "Software Engineering",
      "Web Development",
    ],
    expertise: [
      "Agile & Scrum Practices",
      "Code Reviews",
      "Practicum Mentoring",
    ],
    availability: {
      status: "Limited Slots",
      summary: "Wednesday & Friday, 1:00 PM – 3:30 PM",
      days: ["Wednesday", "Friday"],
      timeOfDay: ["Afternoon"],
    },
    consultationSlots: [
      {
        id: "slot-bt-1",
        day: "Wednesday",
        date: "Oct 28, 2026",
        time: "1:00 PM – 2:00 PM",
        type: "In-Person (Faculty Office)",
        status: "open",
        roomNumber: "Room 210",
      },
    ],
  },
];

export const SUBJECT_FILTER_OPTIONS = [
  "All subjects",
  "Web Development",
  "Database Systems",
  "Statistics",
  "Calculus",
  "Computer Networks",
  "Cybersecurity Fundamentals",
  "Data Structures & Algorithms",
  "Artificial Intelligence",
  "Software Engineering",
];

export const AVAILABILITY_FILTER_OPTIONS = [
  "Any availability",
  "Available today",
  "Available this week",
  "Morning slots",
  "Afternoon slots",
];

export function getFacultyById(id: string): Faculty | undefined {
  return FACULTY_DATA.find((f) => f.id === id);
}

export function searchFaculty(
  query: string,
  subject: string,
  availability: string
): Faculty[] {
  return FACULTY_DATA.filter((faculty) => {
    // 1. Query match
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery =
      !normalizedQuery ||
      faculty.name.toLowerCase().includes(normalizedQuery) ||
      faculty.department.toLowerCase().includes(normalizedQuery) ||
      faculty.subjects.some((s) => s.toLowerCase().includes(normalizedQuery)) ||
      faculty.expertise.some((e) => e.toLowerCase().includes(normalizedQuery));

    // 2. Subject filter
    const matchesSubject =
      subject === "All subjects" ||
      subject === "All Subjects" ||
      !subject ||
      faculty.subjects.includes(subject);

    // 3. Availability filter
    let matchesAvailability = true;
    const lowerAvail = (availability || "").toLowerCase();
    if (lowerAvail && lowerAvail !== "any availability" && lowerAvail !== "all availabilities") {
      if (lowerAvail.includes("today")) {
        matchesAvailability = faculty.availability.status === "Available Today";
      } else if (lowerAvail.includes("week")) {
        matchesAvailability =
          faculty.availability.status === "Available Today" ||
          faculty.availability.status === "Available This Week";
      } else if (lowerAvail.includes("morning")) {
        matchesAvailability = faculty.availability.timeOfDay.includes("Morning");
      } else if (lowerAvail.includes("afternoon")) {
        matchesAvailability = faculty.availability.timeOfDay.includes("Afternoon");
      }
    }

    return matchesQuery && matchesSubject && matchesAvailability;
  });
}

export type FacultyProfile = Faculty;
export const FACULTY_PROFILES = FACULTY_DATA;

