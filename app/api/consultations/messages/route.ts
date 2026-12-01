import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import { isSlotInPast } from "@/lib/bookingTime";
import type { RowDataPacket } from "mysql2";

export interface LiveChatMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderRole: "student" | "faculty";
  senderName: string;
  text: string;
  isRead: boolean;
  createdAt: string;
}

export interface LiveConversation {
  requestId: string;
  topic: string;
  status: string;
  studentId: string;
  studentName: string;
  facultyId: string;
  facultyName: string;
  department: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  messages: LiveChatMessage[];
}

interface ReqRow extends RowDataPacket {
  id: string;
  topic: string;
  status: string;
  student_id: string;
  student_name: string;
  faculty_id: string;
  faculty_name: string;
  department: string;
  slot_date: string;
  end_time: string;
  description: string | null;
  created_at: Date | string;
}

interface MsgRow extends RowDataPacket {
  id: string;
  request_id: string;
  sender_id: string;
  sender_role: "student" | "faculty";
  sender_name: string;
  message: string;
  is_read?: number;
  created_at: Date | string;
}

function formatTime(val: Date | string): string {
  const dt = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(dt.getTime())) return String(val);
  return dt.toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function GET(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", conversations: [], totalUnread: 0 },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const facultyId = searchParams.get("facultyId")?.trim();
    const studentId = searchParams.get("studentId")?.trim();

    if (!facultyId && !studentId) {
      return NextResponse.json({ success: true, conversations: [], totalUnread: 0 });
    }

    const viewerRole: "faculty" | "student" = facultyId ? "faculty" : "student";
    const pool = await getPool();

    // Only return active consultation transactions (hide Completed, Declined, and Cancelled)
    const [reqRows] = facultyId
      ? await pool.query<ReqRow[]>(
          `SELECT * FROM consultation_requests
           WHERE faculty_id = ?
             AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
           ORDER BY updated_at DESC, created_at DESC`,
          [facultyId]
        )
      : await pool.query<ReqRow[]>(
          `SELECT * FROM consultation_requests
           WHERE student_id = ?
             AND status IN ('Pending', 'Approved', 'Alternative Time Proposed')
           ORDER BY updated_at DESC, created_at DESC`,
          [studentId]
        );

    // Filter out any Approved consultation whose scheduled end time has already passed
    const activeReqRows = reqRows.filter(
      (r) => !(r.status === "Approved" && isSlotInPast(r.slot_date, r.end_time))
    );

    if (activeReqRows.length === 0) {
      return NextResponse.json({ success: true, conversations: [], totalUnread: 0 });
    }

    const requestIds = activeReqRows.map((r) => r.id);
    const placeholders = requestIds.map(() => "?").join(",");
    const [msgRows] = await pool.query<MsgRow[]>(
      `SELECT * FROM consultation_messages WHERE request_id IN (${placeholders}) ORDER BY created_at ASC`,
      requestIds
    );

    const msgsByReq = new Map<string, LiveChatMessage[]>();
    const unreadByReq = new Map<string, number>();

    for (const m of msgRows) {
      const isRead = Boolean(m.is_read);
      const list = msgsByReq.get(m.request_id) || [];
      list.push({
        id: m.id,
        requestId: m.request_id,
        senderId: m.sender_id,
        senderRole: m.sender_role,
        senderName: m.sender_name,
        text: m.message,
        isRead,
        createdAt: formatTime(m.created_at),
      });
      msgsByReq.set(m.request_id, list);

      if (!isRead && m.sender_role !== viewerRole) {
        unreadByReq.set(m.request_id, (unreadByReq.get(m.request_id) || 0) + 1);
      }
    }

    let totalUnread = 0;
    const conversations: LiveConversation[] = activeReqRows.map((r) => {
      const msgs = msgsByReq.get(r.id) || [];
      const last = msgs[msgs.length - 1];
      const unreadCount = unreadByReq.get(r.id) || 0;
      totalUnread += unreadCount;
      return {
        requestId: r.id,
        topic: r.topic,
        status: r.status,
        studentId: r.student_id,
        studentName: r.student_name,
        facultyId: r.faculty_id,
        facultyName: r.faculty_name,
        department: r.department,
        lastMessage: last ? last.text : r.description || "Start a conversation about this request...",
        lastTime: last ? last.createdAt : formatTime(r.created_at),
        unreadCount,
        messages: msgs,
      };
    });

    return NextResponse.json({ success: true, conversations, totalUnread });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Database error",
        conversations: [],
        totalUnread: 0,
      },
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
    const requestId = String(body.requestId || "").trim();
    const senderId = String(body.senderId || "").trim();
    const senderRole = body.senderRole === "faculty" ? "faculty" : "student";
    const senderName = String(body.senderName || "").trim();
    const text = String(body.text || "").trim();

    if (!requestId || !senderId || !text) {
      return NextResponse.json(
        { success: false, message: "Missing requestId, senderId, or message text." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [reqCheck] = await pool.query<ReqRow[]>(
      "SELECT status, student_id, faculty_id, slot_date, end_time FROM consultation_requests WHERE id = ? LIMIT 1",
      [requestId]
    );
    const reqRow = reqCheck[0];
    if (!reqRow) {
      return NextResponse.json(
        { success: false, message: "Consultation request not found." },
        { status: 404 }
      );
    }
    if (reqRow.student_id !== senderId && reqRow.faculty_id !== senderId) {
      return NextResponse.json(
        { success: false, message: "You are not a participant in this consultation." },
        { status: 403 }
      );
    }
    if (
      !["Pending", "Approved", "Alternative Time Proposed"].includes(reqRow.status) ||
      (reqRow.status === "Approved" && isSlotInPast(reqRow.slot_date, reqRow.end_time))
    ) {
      return NextResponse.json(
        { success: false, message: "This consultation transaction is already closed." },
        { status: 400 }
      );
    }

    const id = `msg-${randomUUID()}`;
    await pool.query(
      `INSERT INTO consultation_messages (id, request_id, sender_id, sender_role, sender_name, message, is_read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [id, requestId, senderId, senderRole, senderName || senderRole, text]
    );

    // Replying also marks any earlier unread messages from the other party as read
    await pool.query(
      `UPDATE consultation_messages
       SET is_read = 1
       WHERE request_id = ? AND sender_role <> ? AND is_read = 0`,
      [requestId, senderRole]
    );

    return NextResponse.json({
      success: true,
      message: {
        id,
        requestId,
        senderId,
        senderRole,
        senderName: senderName || senderRole,
        text,
        isRead: false,
        createdAt: formatTime(new Date()),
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
    const requestId = String(body.requestId || "").trim();
    const readerRole = body.readerRole === "faculty" ? "faculty" : "student";

    if (!requestId) {
      return NextResponse.json(
        { success: false, message: "Missing requestId." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    await pool.query(
      `UPDATE consultation_messages
       SET is_read = 1
       WHERE request_id = ? AND sender_role <> ? AND is_read = 0`,
      [requestId, readerRole]
    );

    return NextResponse.json({ success: true, requestId });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
