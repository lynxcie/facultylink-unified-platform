// Server-safe module (no React imports). Shared by client code and API routes.
export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: "student" | "faculty" | "admin";
  idNumber: string;
  department: string;
}

export const PRESET_DEMO_USERS: Record<string, DemoUser> = {
  student: {
    id: "usr-student-01",
    name: "Mika Santos",
    email: "student@chmsu.edu.ph",
    role: "student",
    idNumber: "2023-01452",
    department: "College of Computer Studies",
  },
  faculty: {
    id: "dr-elena-villanueva",
    name: "Dr. Elena Villanueva",
    email: "faculty@chmsu.edu.ph",
    role: "faculty",
    idNumber: "FAC-0084",
    department: "Information Technology",
  },
  admin: {
    id: "usr-admin-01",
    name: "Alex Reyes",
    email: "admin.demo@example.com",
    role: "admin",
    idNumber: "ADM-0012",
    department: "Academic Affairs Administration",
  },
};
