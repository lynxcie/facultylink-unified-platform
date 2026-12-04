/**
 * Shared type definitions for faculty directory profiles.
 * All faculty data comes live from MySQL (see lib/useLiveUsers.ts → dbUserToFacultyProfile);
 * nothing in this file is hardcoded sample data.
 */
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

export type FacultyProfile = Faculty;
