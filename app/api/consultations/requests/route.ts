import { NextResponse } from "next/server";
import { randomInt, randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import {
  isSlotInPast,
  isEndAfterStart,
  to24HourTime,
  formatSlotDateDisplay,
  formatTime12h,
} from "@/lib/bookingTime";
import type { RowDataPacket } from "mysql2";

export interface DbConsultationRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  facultyId: string;
  facultyName: string;
  department: string;
  slotId: string | null;
  slotDate: string;
  startTime: string;
  endTime: string;
  dateDisplay: string;
  timeDisplay: string;
  location: string;
  topic: string;
  description: string;
  status:
    | "Pending"
    | "Approved"
    | "Declined"
    | "Alternative Time Proposed"
    | "Completed"
    | "Cancelled";
  updatedAt: string;
  feedback?: { rating: number; comment: string; submittedAt: string } | null;
}

interface RequestRow extends RowDataPacket {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  faculty_id: string;
  faculty_name: string;
  department: string;
  slot_id: string | null;
  slot_date: string;
  start_time: string;
  end_time: string;
  location: string;
  topic: string;
  description: string | null;
  status: DbConsultationRequest["status"];
  updated_at: Date | string;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
  feedback_at?: Date | string | null;
}

function mapRow(r: RequestRow): DbConsultationRequest {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name,
    studentEmail: r.student_email,
    facultyId: r.faculty_id,
    facultyName: r.faculty_name,
    department: r.department,
    slotId: r.slot_id,
    slotDate: r.slot_date,
    startTime: r.start_time,
    endTime: r.end_time,
    dateDisplay: formatSlotDateDisplay(r.slot_date),
    timeDisplay: `${formatTime12h(r.start_time)} – ${formatTime12h(r.end_time)}`,
    location: r.location,
    topic: r.topic,
    description: r.description || "",
    status: r.status,
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    feedback:
      r.feedback_rating !== null && r.feedback_rating !== undefined
        ? {
            rating: Number(r.feedback_rating),
            comment: r.feedback_comment || "",
            submittedAt: r.feedback_at
              ? r.feedback_at instanceof Date
                ? r.feedback_at.toISOString()
                : String(r.feedback_at)
              : "",
          }
        : null,
  };
}

export async function GET(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", requests: [] }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const facultyId = searchParams.get("facultyId")?.trim();
    const studentId = searchParams.get("studentId")?.trim();

    const pool = await getPool();
    let rows: RequestRow[];
    if (facultyId) {
      const [res] = await pool.query<RequestRow[]>(
        "SELECT * FROM consultation_requests WHERE faculty_id = ? ORDER BY created_at DESC",
        [facultyId]
      );
      rows = res;
    } else if (studentId) {
      const [res] = await pool.query<RequestRow[]>(
        "SELECT * FROM consultation_requests WHERE student_id = ? ORDER BY created_at DESC",
        [studentId]
      );
      rows = res;
    } else {
      const [res] = await pool.query<RequestRow[]>(
        "SELECT * FROM consultation_requests ORDER BY created_at DESC"
      );
      rows = res;
    }

    // Auto-mark Approved consultations as Completed once their scheduled end time has passed
    const expiredApprovedIds = rows
      .filter((r) => r.status === "Approved" && isSlotInPast(r.slot_date, r.end_time))
      .map((r) => r.id);

    if (expiredApprovedIds.length > 0) {
      const placeholders = expiredApprovedIds.map(() => "?").join(", ");
      await pool.query(
        `UPDATE consultation_requests SET status = 'Completed' WHERE id IN (${placeholders})`,
        expiredApprovedIds
      );
      const expiredSet = new Set(expiredApprovedIds);
      rows = rows.map((r) =>
        expiredSet.has(r.id) ? { ...r, status: "Completed" as const } : r
      );
    }

    return NextResponse.json({ success: true, requests: rows.map(mapRow) });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error", requests: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const studentId = String(body.studentId || "").trim();
    const studentName = String(body.studentName || "Student").trim();
    const studentEmail = String(body.studentEmail || "").trim().toLowerCase();
    const facultyId = String(body.facultyId || "").trim();
    const facultyName = String(body.facultyName || "").trim();
    const department = String(body.department || "").trim();
    const slotId = body.slotId ? String(body.slotId).trim() : null;
    const slotDate = String(body.slotDate || "").trim();
    const startTime = to24HourTime(String(body.startTime || ""));
    const endTime = to24HourTime(String(body.endTime || ""));
    const location = String(body.location || "Faculty Office").trim();
    const topic = String(body.topic || "").trim();
    const description = String(body.description || "").trim();

    if (!studentId || !facultyId || !slotDate || !startTime || !endTime || !topic) {
      return NextResponse.json(
        { success: false, message: "Please select a valid consultation slot and enter a learning topic." },
        { status: 400 }
      );
    }

    // 1. Block past dates / times and invalid ranges
    if (isSlotInPast(slotDate, startTime)) {
      return NextResponse.json(
        { success: false, message: "This consultation slot is already in the past. Please choose an upcoming date and time." },
        { status: 400 }
      );
    }

    if (!isEndAfterStart(startTime, endTime)) {
      return NextResponse.json(
        { success: false, message: "End time must be later than start time." },
        { status: 400 }
      );
    }

    const pool = await getPool();

    if (studentId === facultyId) {
      return NextResponse.json(
        { success: false, message: "You cannot book a consultation with yourself." },
        { status: 400 }
      );
    }

    // 1a. Verify the student account exists, is active, and resolve authoritative name/email from users
    const [stuRows] = await pool.query<
      (RowDataPacket & {
        id: string;
        name: string;
        email: string;
        role: string;
        is_active: number;
      })[]
    >(
      "SELECT id, name, email, role, is_active FROM users WHERE id = ? LIMIT 1",
      [studentId]
    );
    const stuUser = stuRows[0];
    if (!stuUser || stuUser.role !== "student" || Number(stuUser.is_active) !== 1) {
      return NextResponse.json(
        {
          success: false,
          code: "STUDENT_UNAVAILABLE",
          message: "Only active student accounts can submit consultation requests.",
        },
        { status: 403 }
      );
    }
    const resolvedStudentName = stuUser.name || studentName;
    const resolvedStudentEmail = stuUser.email || studentEmail;

    // 1b. Verify the target faculty member is still active, approved, and publicly visible
    const [facRows] = await pool.query<
      (RowDataPacket & {
        id: string;
        name: string;
        department: string;
        role: string;
        is_active: number;
        is_approved: number;
        is_public: number;
      })[]
    >(
      "SELECT id, name, department, role, is_active, is_approved, is_public FROM users WHERE id = ? LIMIT 1",
      [facultyId]
    );
    const facUser = facRows[0];
    if (
      !facUser ||
      facUser.role !== "faculty" ||
      Number(facUser.is_active) !== 1 ||
      Number(facUser.is_approved) !== 1 ||
      Number(facUser.is_public) !== 1
    ) {
      return NextResponse.json(
        {
          success: false,
          code: "FACULTY_UNAVAILABLE",
          message:
            "This faculty member is currently unavailable or hidden from the public directory and cannot accept new bookings.",
        },
        { status: 400 }
      );
    }
    const resolvedFacultyName = facUser.name || facultyName;
    const resolvedDepartment = facUser.department || department;

    // 2. Block if an Approved (confirmed) or Alternative Time Proposed hold overlaps this faculty + date + time
    const [confirmed] = await pool.query<RequestRow[]>(
      `SELECT id, status FROM consultation_requests
       WHERE faculty_id = ?
         AND slot_date = ?
         AND status IN ('Approved', 'Alternative Time Proposed')
         AND start_time < ?
         AND end_time > ?
       LIMIT 1`,
      [facultyId, slotDate, endTime, startTime]
    );
    if (confirmed.length > 0) {
      return NextResponse.json(
        {
          success: false,
          code: "SLOT_ALREADY_CONFIRMED",
          message:
            confirmed[0].status === "Approved"
              ? "This date and time is already confirmed for another appointment. Please choose a different slot."
              : "This date and time is currently reserved for another student's proposed schedule. Please choose a different slot.",
        },
        { status: 409 }
      );
    }

    // 3. Block overlapping active request by the same student (with this OR any other faculty member)
    const [sameStudentDup] = await pool.query<RequestRow[]>(
      `SELECT id, faculty_id, faculty_name, start_time, end_time FROM consultation_requests
       WHERE student_id = ?
         AND slot_date = ?
         AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
         AND start_time < ?
         AND end_time > ?
       LIMIT 1`,
      [studentId, slotDate, endTime, startTime]
    );
    if (sameStudentDup.length > 0) {
      const dup = sameStudentDup[0];
      const sameFac = dup.faculty_id === facultyId;
      return NextResponse.json(
        {
          success: false,
          code: "DUPLICATE_REQUEST",
          message: sameFac
            ? "You already have an active request for this faculty member at this exact date and time."
            : `You already have an active consultation request with ${dup.faculty_name} (${formatTime12h(dup.start_time)} – ${formatTime12h(dup.end_time)}) on this date. You cannot double-book yourself at the same time.`,
        },
        { status: 409 }
      );
    }

    let id = "";
    let inserted = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      id = attempt < 4 ? `REQ-${randomInt(1000, 10000)}` : `REQ-${randomInt(100000, 1000000)}`;
      try {
        await pool.query(
          `INSERT INTO consultation_requests
            (id, student_id, student_name, student_email, faculty_id, faculty_name, department, slot_id, slot_date, start_time, end_time, location, topic, description, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
          [
            id,
            studentId,
            resolvedStudentName,
            resolvedStudentEmail,
            facultyId,
            resolvedFacultyName,
            resolvedDepartment,
            slotId,
            slotDate,
            startTime,
            endTime,
            location,
            topic,
            description,
          ]
        );
        inserted = true;
        break;
      } catch (err: unknown) {
        if ((err as { code?: string }).code === "ER_DUP_ENTRY" && attempt < 5) {
          continue;
        }
        throw err;
      }
    }
    if (!inserted) {
      return NextResponse.json(
        { success: false, message: "Could not generate a unique booking reference. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      request: {
        id,
        studentId,
        studentName: resolvedStudentName,
        studentEmail: resolvedStudentEmail,
        facultyId,
        facultyName: resolvedFacultyName,
        department: resolvedDepartment,
        slotId,
        slotDate,
        startTime,
        endTime,
        dateDisplay: formatSlotDateDisplay(slotDate),
        timeDisplay: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
        location,
        topic,
        description,
        status: "Pending",
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim() as DbConsultationRequest["status"];

    const hasFeedback = body.feedback !== undefined && body.feedback !== null;

    if (!id || (!status && !hasFeedback)) {
      return NextResponse.json({ success: false, message: "Missing id or status." }, { status: 400 });
    }

    const pool = await getPool();
    const [existingRows] = await pool.query<RequestRow[]>(
      "SELECT * FROM consultation_requests WHERE id = ? LIMIT 1",
      [id]
    );
    const target = existingRows[0];
    if (!target) {
      return NextResponse.json({ success: false, message: "Request not found." }, { status: 404 });
    }

    // Feedback-only update (does not change status)
    if (hasFeedback) {
      if (target.status !== "Completed") {
        return NextResponse.json(
          { success: false, message: "Feedback can only be submitted for completed consultations." },
          { status: 400 }
        );
      }
      const rating = Number(body.feedback?.rating);
      const comment = String(body.feedback?.comment ?? "").trim().slice(0, 2000);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json(
          { success: false, message: "Rating must be a whole number from 1 to 5." },
          { status: 400 }
        );
      }
      await pool.query(
        "UPDATE consultation_requests SET feedback_rating = ?, feedback_comment = ?, feedback_at = NOW() WHERE id = ?",
        [rating, comment, id]
      );
      return NextResponse.json({
        success: true,
        id,
        feedback: { rating, comment, submittedAt: new Date().toISOString() },
      });
    }

    // Enforce valid state transitions (cannot modify terminal Completed / Declined / Cancelled requests)
    if (
      target.status === "Completed" ||
      target.status === "Declined" ||
      target.status === "Cancelled"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `This consultation is already ${target.status.toLowerCase()} and can no longer be changed.`,
        },
        { status: 400 }
      );
    }

    if (status === "Cancelled" && target.status === "Approved" && isSlotInPast(target.slot_date, target.end_time)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This consultation's scheduled time has already ended and cannot be cancelled.",
        },
        { status: 400 }
      );
    }

    if (status === "Completed") {
      if (target.status !== "Approved") {
        return NextResponse.json(
          {
            success: false,
            message: "Only approved consultations can be marked as completed.",
          },
          { status: 400 }
        );
      }
      if (!isSlotInPast(target.slot_date, target.end_time)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Cannot mark this consultation as completed before its scheduled date and time have passed.",
          },
          { status: 400 }
        );
      }
    }

    // Propose Alternative Time: require a valid future date & time and update the slot fields
    if (status === "Alternative Time Proposed") {
      const slotDate = String(body.slotDate || "").trim();
      const startTime = to24HourTime(String(body.startTime || ""));
      const endTime = to24HourTime(String(body.endTime || ""));
      const location = String(body.location || target.location || "Faculty Office").trim();

      if (!slotDate || !startTime || !endTime) {
        return NextResponse.json(
          {
            success: false,
            message: "Please choose a proposed date, start time, and end time.",
          },
          { status: 400 }
        );
      }

      if (isSlotInPast(slotDate, startTime)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Proposed alternative date and time cannot be in the past. Please choose an upcoming date and time.",
          },
          { status: 400 }
        );
      }

      if (!isEndAfterStart(startTime, endTime)) {
        return NextResponse.json(
          {
            success: false,
            message: "End time must be later than start time.",
          },
          { status: 400 }
        );
      }

      if (
        slotDate === target.slot_date &&
        startTime === target.start_time &&
        endTime === target.end_time
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Please choose a different date or time than the current consultation schedule.",
          },
          { status: 400 }
        );
      }

      const [conflict] = await pool.query<RequestRow[]>(
        `SELECT id, student_name, status, start_time, end_time FROM consultation_requests
         WHERE faculty_id = ?
           AND slot_date = ?
           AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
           AND id <> ?
           AND start_time < ?
           AND end_time > ?
         LIMIT 1`,
        [target.faculty_id, slotDate, id, endTime, startTime]
      );
      if (conflict.length > 0) {
        const c = conflict[0];
        const range = `${formatTime12h(c.start_time)} – ${formatTime12h(c.end_time)}`;
        const dateLabel = formatSlotDateDisplay(slotDate);
        const message =
          c.status === "Approved"
            ? `Cannot propose ${range} on ${dateLabel} — it overlaps with an already approved appointment for ${c.student_name}. Please choose a different date or time.`
            : c.status === "Pending"
            ? `Cannot propose ${range} on ${dateLabel} — there is already a pending consultation request from ${c.student_name} on this schedule. Please choose a different date or time.`
            : `You already proposed ${range} on ${dateLabel} to ${c.student_name}. Please choose a different date or time so two students are not offered the same slot.`;
        return NextResponse.json(
          {
            success: false,
            code: "SLOT_ALREADY_RESERVED",
            message,
          },
          { status: 409 }
        );
      }

      // Prevent proposing a time when this student already has ANY active consultation (Pending / Approved / Proposed) with another faculty
      const [studentConflict] = await pool.query<RequestRow[]>(
        `SELECT id, faculty_name, status, start_time, end_time FROM consultation_requests
         WHERE student_id = ?
           AND slot_date = ?
           AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
           AND id <> ?
           AND start_time < ?
           AND end_time > ?
         LIMIT 1`,
        [target.student_id, slotDate, id, endTime, startTime]
      );
      if (studentConflict.length > 0) {
        const sc = studentConflict[0];
        const range = `${formatTime12h(sc.start_time)} – ${formatTime12h(sc.end_time)}`;
        const dateLabel = formatSlotDateDisplay(slotDate);
        const conflictDesc =
          sc.status === "Approved"
            ? `a confirmed consultation with ${sc.faculty_name}`
            : sc.status === "Pending"
            ? `a pending consultation request with ${sc.faculty_name}`
            : `a proposed alternative schedule with ${sc.faculty_name}`;
        return NextResponse.json(
          {
            success: false,
            code: "STUDENT_SCHEDULE_CONFLICT",
            message: `${target.student_name} already has ${conflictDesc} (${range}) on ${dateLabel}. Please choose another time.`,
          },
          { status: 409 }
        );
      }

      await pool.query(
        `UPDATE consultation_requests
         SET status = 'Alternative Time Proposed',
             slot_date = ?,
             start_time = ?,
             end_time = ?,
             location = ?
         WHERE id = ?`,
        [slotDate, startTime, endTime, location, id]
      );

      // Free the old slot ONLY if no other Approved request still holds it
      const [oldStillApproved] = await pool.query<RequestRow[]>(
        `SELECT id FROM consultation_requests
         WHERE faculty_id = ? AND slot_date = ? AND status = 'Approved' AND id <> ?
           AND start_time < ? AND end_time > ?
         LIMIT 1`,
        [target.faculty_id, target.slot_date, id, target.end_time, target.start_time]
      );
      if (oldStillApproved.length === 0) {
        await pool.query(
          `UPDATE faculty_slots
           SET status = 'Available'
           WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?`,
          [target.faculty_id, target.slot_date, target.end_time, target.start_time]
        );
      }

      // Ensure the proposed future time also exists in faculty_slots so if the student declines/cancels,
      // this available time automatically opens up for other students to book.
      const [existingSlot] = await pool.query<RowDataPacket[]>(
        `SELECT id FROM faculty_slots
         WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?
         LIMIT 1`,
        [target.faculty_id, slotDate, endTime, startTime]
      );
      if (existingSlot.length === 0) {
        await pool.query(
          `INSERT INTO faculty_slots (id, faculty_id, faculty_name, slot_date, start_time, end_time, location, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
          [
            `slot-${randomUUID()}`,
            target.faculty_id,
            target.faculty_name,
            slotDate,
            startTime,
            endTime,
            location,
          ]
        );
      }

      return NextResponse.json({
        success: true,
        id,
        status,
        slotDate,
        startTime,
        endTime,
        location,
        dateDisplay: formatSlotDateDisplay(slotDate),
        timeDisplay: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
      });
    }

    // Prevent confirming two appointments on the exact same faculty + date + time
    if (status === "Approved") {
      if (isSlotInPast(target.slot_date, target.start_time)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Cannot approve an appointment whose date and time have already passed. Please propose an alternative future time instead.",
          },
          { status: 400 }
        );
      }

      const [conflict] = await pool.query<RequestRow[]>(
        `SELECT id, student_name, status, start_time, end_time FROM consultation_requests
         WHERE faculty_id = ?
           AND slot_date = ?
           AND status IN ('Approved', 'Alternative Time Proposed')
           AND id <> ?
           AND start_time < ?
           AND end_time > ?
         LIMIT 1`,
        [target.faculty_id, target.slot_date, id, target.end_time, target.start_time]
      );
      if (conflict.length > 0) {
        const c = conflict[0];
        const range = `${formatTime12h(c.start_time)} – ${formatTime12h(c.end_time)}`;
        const message =
          c.status === "Approved"
            ? `This time overlaps with an ongoing/approved appointment for ${c.student_name} (${range}). You cannot confirm overlapping appointments.`
            : `This time is currently reserved for an alternative time proposal to ${c.student_name} (${range}). Please decline or propose a different time.`;
        return NextResponse.json(
          {
            success: false,
            code: "SLOT_ALREADY_CONFIRMED",
            message,
          },
          { status: 409 }
        );
      }

      // Also prevent confirming if this student already has an Approved consultation at the same time with another faculty
      const [studentApprovedConflict] = await pool.query<RequestRow[]>(
        `SELECT id, faculty_name, start_time, end_time FROM consultation_requests
         WHERE student_id = ?
           AND slot_date = ?
           AND status = 'Approved'
           AND id <> ?
           AND start_time < ?
           AND end_time > ?
         LIMIT 1`,
        [target.student_id, target.slot_date, id, target.end_time, target.start_time]
      );
      if (studentApprovedConflict.length > 0) {
        const sc = studentApprovedConflict[0];
        return NextResponse.json(
          {
            success: false,
            code: "STUDENT_SCHEDULE_CONFLICT",
            message: `${target.student_name} already has a confirmed appointment with ${sc.faculty_name} (${formatTime12h(sc.start_time)} – ${formatTime12h(sc.end_time)}) at this time.`,
          },
          { status: 409 }
        );
      }
    }

    await pool.query("UPDATE consultation_requests SET status = ? WHERE id = ?", [status, id]);

    // Sync faculty_slots table status (using overlap match so any overlapping slot is marked Booked)
    if (status === "Approved") {
      await pool.query(
        `UPDATE faculty_slots
         SET status = 'Booked'
         WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?`,
        [target.faculty_id, target.slot_date, target.end_time, target.start_time]
      );
    } else if (status === "Declined" || status === "Cancelled" || status === "Completed") {
      // Only release faculty_slots back to Available if NO OTHER Approved appointment still holds this slot
      const [otherApproved] = await pool.query<RequestRow[]>(
        `SELECT id FROM consultation_requests
         WHERE faculty_id = ? AND slot_date = ? AND status = 'Approved' AND id <> ?
           AND start_time < ? AND end_time > ?
         LIMIT 1`,
        [target.faculty_id, target.slot_date, id, target.end_time, target.start_time]
      );
      if (otherApproved.length === 0) {
        await pool.query(
          `UPDATE faculty_slots
           SET status = 'Available'
           WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?`,
          [target.faculty_id, target.slot_date, target.end_time, target.start_time]
        );
      }

      // If a future Approved or Alternative Time Proposed schedule was declined/cancelled
      // and wasn't already in faculty_slots, publish it as Available so other students can book it.
      if (
        (status === "Declined" || status === "Cancelled") &&
        (target.status === "Alternative Time Proposed" || target.status === "Approved") &&
        !isSlotInPast(target.slot_date, target.start_time)
      ) {
        const [existingSlot] = await pool.query<RowDataPacket[]>(
          `SELECT id FROM faculty_slots
           WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?
           LIMIT 1`,
          [target.faculty_id, target.slot_date, target.end_time, target.start_time]
        );
        if (existingSlot.length === 0) {
          await pool.query(
            `INSERT INTO faculty_slots (id, faculty_id, faculty_name, slot_date, start_time, end_time, location, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
            [
              `slot-${randomUUID()}`,
              target.faculty_id,
              target.faculty_name,
              target.slot_date,
              target.start_time,
              target.end_time,
              target.location || "Faculty Office",
            ]
          );
        }
      }
    }

    return NextResponse.json({ success: true, id, status });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
