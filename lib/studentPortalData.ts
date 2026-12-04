/**
 * Shared type definitions for the Student / Faculty portals.
 * All records come live from MySQL through the /api routes; nothing here is hardcoded sample data.
 */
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

export interface FacultyAvailabilitySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: "Available" | "Booked";
  bookedBy?: string;
  bookedRequestId?: string;
}
