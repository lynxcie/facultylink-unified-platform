import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import { isSlotInPast, isEndAfterStart, to24HourTime } from "@/lib/bookingTime";
import type { RowDataPacket } from "mysql2";

export interface DbFacultySlot {
  id: string;
  facultyId: string;
  facultyName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  location: string;
  status: "Available" | "Booked";
  bookedReason?: "confirmed" | "proposed";
  bookedBy?: string;
  bookedRequestId?: string;
  pendingCount?: number;
  requestedByStudent?: boolean;
  studentConflictFaculty?: string;
}

interface SlotRow extends RowDataPacket {
  id: string;
  faculty_id: string;
  faculty_name: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  location: string;
  status: "Available" | "Booked";
}

interface ReservedRow extends RowDataPacket {
  id?: string;
  faculty_id: string;
  faculty_name?: string;
  student_name?: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  status?: string;
}

export async function GET(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", slots: [] }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const facultyId = searchParams.get("facultyId")?.trim();
    const studentId = searchParams.get("studentId")?.trim();
    const includePast = searchParams.get("includePast") === "true";

    const pool = await getPool();
    const [rows] = facultyId
      ? await pool.query<SlotRow[]>(
          "SELECT * FROM faculty_slots WHERE faculty_id = ? ORDER BY slot_date ASC, start_time ASC",
          [facultyId]
        )
      : await pool.query<SlotRow[]>(
          "SELECT * FROM faculty_slots ORDER BY slot_date ASC, start_time ASC"
        );

    // Cross-check with live active requests so booked status & pending counts are always authoritative
    const [activeReqRows] = facultyId
      ? await pool.query<ReservedRow[]>(
          "SELECT id, faculty_id, student_name, slot_date, start_time, end_time, status FROM consultation_requests WHERE faculty_id = ? AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')",
          [facultyId]
        )
      : await pool.query<ReservedRow[]>(
          "SELECT id, faculty_id, student_name, slot_date, start_time, end_time, status FROM consultation_requests WHERE status IN ('Pending', 'Approved', 'Alternative Time Proposed')"
        );

    const reservedRows = activeReqRows.filter(
      (r) =>
        (r.status === "Approved" && !isSlotInPast(r.slot_date, r.end_time)) ||
        r.status === "Alternative Time Proposed"
    );
    const pendingRows = activeReqRows.filter((r) => r.status === "Pending");

    // If studentId is provided, find ALL slots this student already has an active request on (across ANY faculty)
    let studentPendingRows: ReservedRow[] = [];
    if (studentId) {
      const [sRows] = await pool.query<ReservedRow[]>(
        "SELECT faculty_id, faculty_name, slot_date, start_time, end_time, status FROM consultation_requests WHERE student_id = ? AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')",
        [studentId]
      );
      studentPendingRows = sRows;
    }

    const slots: DbFacultySlot[] = rows
      .filter((r) => includePast || !isSlotInPast(r.slot_date, r.start_time))
      .map((r) => {
        const reservedMatch = reservedRows.find(
          (req) =>
            req.faculty_id === r.faculty_id &&
            req.slot_date === r.slot_date &&
            req.start_time < r.end_time &&
            req.end_time > r.start_time
        );
        const pendingCount = pendingRows.filter(
          (req) =>
            req.faculty_id === r.faculty_id &&
            req.slot_date === r.slot_date &&
            req.start_time < r.end_time &&
            req.end_time > r.start_time
        ).length;
        const studentMatch = studentPendingRows.find(
          (req) =>
            req.slot_date === r.slot_date &&
            req.start_time < r.end_time &&
            req.end_time > r.start_time
        );
        const requestedByStudent = Boolean(studentMatch);
        const studentConflictFaculty =
          studentMatch && studentMatch.faculty_id !== r.faculty_id
            ? studentMatch.faculty_name || "Another Faculty"
            : undefined;
        // Derive booked state strictly from live active requests (prevents stale 'Booked' locks)
        const isBooked = Boolean(reservedMatch);
        const bookedReason: "confirmed" | "proposed" | undefined = isBooked
          ? reservedMatch?.status === "Alternative Time Proposed"
            ? "proposed"
            : "confirmed"
          : undefined;
        return {
          id: r.id,
          facultyId: r.faculty_id,
          facultyName: r.faculty_name,
          slotDate: r.slot_date,
          startTime: r.start_time,
          endTime: r.end_time,
          location: r.location,
          status: isBooked ? "Booked" : "Available",
          bookedReason,
          bookedBy: reservedMatch?.student_name,
          bookedRequestId: reservedMatch?.id,
          pendingCount,
          requestedByStudent,
          studentConflictFaculty,
        };
      });

    return NextResponse.json({ success: true, slots });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error", slots: [] },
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
    const facultyId = String(body.facultyId || "").trim();
    const facultyName = String(body.facultyName || "").trim();
    const slotDate = String(body.slotDate || "").trim();
    const startTime = to24HourTime(String(body.startTime || ""));
    const endTime = to24HourTime(String(body.endTime || ""));
    const location = String(body.location || "Faculty Office").trim();

    if (!facultyId || !slotDate || !startTime || !endTime) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid date, start time, and end time." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate)) {
      return NextResponse.json(
        { success: false, message: "Please select a valid date from the calendar." },
        { status: 400 }
      );
    }

    if (isSlotInPast(slotDate, startTime)) {
      return NextResponse.json(
        { success: false, message: "Cannot add a consultation slot in the past. Please choose a future date and time." },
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

    // Verify faculty exists and is active, and resolve authoritative name from users
    const [facRows] = await pool.query<
      (RowDataPacket & { id: string; name: string; role: string; is_active: number })[]
    >(
      "SELECT id, name, role, is_active FROM users WHERE id = ? LIMIT 1",
      [facultyId]
    );
    const facUser = facRows[0];
    if (!facUser || facUser.role !== "faculty" || Number(facUser.is_active) !== 1) {
      return NextResponse.json(
        { success: false, message: "Only active faculty accounts can create consultation slots." },
        { status: 403 }
      );
    }
    const resolvedFacultyName = facUser.name || facultyName || "Faculty Member";

    // Prevent overlapping slots on the same date for the same faculty member
    const [overlapping] = await pool.query<SlotRow[]>(
      `SELECT id, start_time, end_time FROM faculty_slots
       WHERE faculty_id = ? AND slot_date = ? AND start_time < ? AND end_time > ?
       LIMIT 1`,
      [facultyId, slotDate, endTime, startTime]
    );
    if (overlapping.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "This time overlaps with an existing consultation slot on the same date. Please choose a non-overlapping time.",
        },
        { status: 409 }
      );
    }

    const id = `slot-${randomUUID()}`;
    try {
      await pool.query(
        `INSERT INTO faculty_slots (id, faculty_id, faculty_name, slot_date, start_time, end_time, location, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
        [id, facultyId, resolvedFacultyName, slotDate, startTime, endTime, location]
      );
    } catch (err: unknown) {
      if ((err as { code?: string }).code === "ER_DUP_ENTRY") {
        return NextResponse.json(
          { success: false, message: "You already added this exact date and time slot." },
          { status: 409 }
        );
      }
      throw err;
    }

    return NextResponse.json({
      success: true,
      slot: {
        id,
        facultyId,
        facultyName: resolvedFacultyName,
        slotDate,
        startTime,
        endTime,
        location,
        status: "Available",
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    const facultyIdParam = searchParams.get("facultyId")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, message: "Missing slot id." }, { status: 400 });
    }
    const pool = await getPool();
    const [slotRows] = await pool.query<SlotRow[]>(
      "SELECT * FROM faculty_slots WHERE id = ? LIMIT 1",
      [id]
    );
    const slot = slotRows[0];
    if (!slot) {
      return NextResponse.json({ success: false, message: "Slot not found." }, { status: 404 });
    }
    if (facultyIdParam && slot.faculty_id !== facultyIdParam) {
      return NextResponse.json(
        { success: false, message: "You can only delete your own consultation slots." },
        { status: 403 }
      );
    }
    if (slot && !isSlotInPast(slot.slot_date, slot.start_time)) {
      const [activeReqs] = await pool.query<ReservedRow[]>(
        `SELECT id, student_name, status, faculty_id, slot_date, start_time, end_time FROM consultation_requests
         WHERE faculty_id = ? AND slot_date = ? AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
           AND start_time < ? AND end_time > ?
         ORDER BY FIELD(status, 'Approved', 'Alternative Time Proposed', 'Pending')
         LIMIT 1`,
        [slot.faculty_id, slot.slot_date, slot.end_time, slot.start_time]
      );
      if (activeReqs.length > 0) {
        const blocking = activeReqs[0];
        const reason =
          blocking.status === "Approved"
            ? `Cannot remove this slot because it already has a confirmed appointment with ${blocking.student_name || "a student"} (${blocking.id}). Reschedule or resolve the appointment first.`
            : blocking.status === "Alternative Time Proposed"
            ? `Cannot remove this slot because it is currently offered as an alternative time to ${blocking.student_name || "a student"} (${blocking.id}).`
            : `Cannot remove this slot because there are pending student consultation request(s) for this time (${blocking.id}). Please approve, decline, or propose an alternative time first.`;
        return NextResponse.json(
          {
            success: false,
            message: reason,
          },
          { status: 409 }
        );
      }
    }

    await pool.query("DELETE FROM faculty_slots WHERE id = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
