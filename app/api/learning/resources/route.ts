import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export interface DbLearningResource {
  id: string;
  facultyId: string;
  facultyAuthor: string;
  type: "Reference link" | "Notes" | "Document";
  title: string;
  description: string;
  subject: string;
  url: string;
  status: "Published" | "Draft";
  updatedAt: string;
}

interface ResourceRow extends RowDataPacket {
  id: string;
  faculty_id: string;
  faculty_name: string;
  type: DbLearningResource["type"];
  title: string;
  description: string | null;
  subject: string;
  url: string;
  status: DbLearningResource["status"];
  updated_at: Date | string;
}

const VALID_TYPES = ["Reference link", "Notes", "Document"] as const;
const VALID_STATUS = ["Published", "Draft"] as const;

function mapRow(r: ResourceRow): DbLearningResource {
  return {
    id: r.id,
    facultyId: r.faculty_id,
    facultyAuthor: r.faculty_name,
    type: r.type,
    title: r.title,
    description: r.description || "",
    subject: r.subject,
    url: r.url || "",
    status: r.status,
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

function notConfigured() {
  return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", resources: [] }, { status: 503 });
}

function fail(error: unknown) {
  return NextResponse.json(
    { success: false, message: error instanceof Error ? error.message : "Database error" },
    { status: 500 }
  );
}

/**
 * GET /api/learning/resources
 *  ?facultyId=…  -> every resource (incl. drafts) owned by that faculty
 *  ?studentId=…  -> published resources only from faculty this student has an active request with
 */
export async function GET(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const { searchParams } = new URL(request.url);
    const facultyId = searchParams.get("facultyId")?.trim();
    const studentId = searchParams.get("studentId")?.trim();
    const pool = await getPool();

    let rows: ResourceRow[];
    if (facultyId) {
      [rows] = await pool.query<ResourceRow[]>(
        "SELECT * FROM learning_resources WHERE faculty_id = ? ORDER BY created_at DESC",
        [facultyId]
      );
    } else if (studentId) {
      [rows] = await pool.query<ResourceRow[]>(
        `SELECT r.* FROM learning_resources r
         WHERE r.status = 'Published'
           AND r.faculty_id IN (
             SELECT DISTINCT faculty_id FROM consultation_requests
             WHERE student_id = ? AND status NOT IN ('Cancelled', 'Declined')
           )
         ORDER BY r.created_at DESC`,
        [studentId]
      );
    } else {
      return NextResponse.json(
        { success: false, message: "facultyId or studentId is required.", resources: [] },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, resources: rows.map(mapRow) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const body = await request.json();
    const facultyId = String(body.facultyId || "").trim();
    const facultyName = String(body.facultyName || "").trim() || "Faculty Member";
    const type = String(body.type || "Reference link") as DbLearningResource["type"];
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const subject = String(body.subject || "").trim();
    const url = String(body.url || "").trim();
    const status = String(body.status || "Published") as DbLearningResource["status"];

    if (!facultyId || !title || !subject) {
      return NextResponse.json(
        { success: false, message: "Title and subject are required." },
        { status: 400 }
      );
    }
    if (!VALID_TYPES.includes(type) || !VALID_STATUS.includes(status)) {
      return NextResponse.json({ success: false, message: "Invalid type or status." }, { status: 400 });
    }
    if (type === "Reference link" && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { success: false, message: "A valid http(s) resource URL is required for reference links." },
        { status: 400 }
      );
    }
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { success: false, message: "Resource URL must start with http:// or https://" },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const id = `res-${randomUUID()}`;
    await pool.query(
      `INSERT INTO learning_resources
        (id, faculty_id, faculty_name, type, title, description, subject, url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, facultyId, facultyName, type, title, description, subject, url, status]
    );

    const [rows] = await pool.query<ResourceRow[]>("SELECT * FROM learning_resources WHERE id = ?", [id]);
    return NextResponse.json({ success: true, resource: mapRow(rows[0]) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const facultyId = String(body.facultyId || "").trim();
    if (!id || !facultyId) {
      return NextResponse.json({ success: false, message: "Missing id or facultyId." }, { status: 400 });
    }

    const pool = await getPool();
    const [existing] = await pool.query<ResourceRow[]>(
      "SELECT * FROM learning_resources WHERE id = ? LIMIT 1",
      [id]
    );
    const current = existing[0];
    if (!current) {
      return NextResponse.json({ success: false, message: "Learning material not found." }, { status: 404 });
    }
    if (current.faculty_id !== facultyId) {
      return NextResponse.json(
        { success: false, message: "You can only edit your own learning materials." },
        { status: 403 }
      );
    }

    const type = String(body.type ?? current.type) as DbLearningResource["type"];
    const title = String(body.title ?? current.title).trim();
    const description = String(body.description ?? current.description ?? "").trim();
    const subject = String(body.subject ?? current.subject).trim();
    const url = String(body.url ?? current.url ?? "").trim();
    const status = String(body.status ?? current.status) as DbLearningResource["status"];

    if (!title || !subject) {
      return NextResponse.json(
        { success: false, message: "Title and subject are required." },
        { status: 400 }
      );
    }
    if (!VALID_TYPES.includes(type) || !VALID_STATUS.includes(status)) {
      return NextResponse.json({ success: false, message: "Invalid type or status." }, { status: 400 });
    }
    if (type === "Reference link" && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { success: false, message: "A valid http(s) resource URL is required for reference links." },
        { status: 400 }
      );
    }
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { success: false, message: "Resource URL must start with http:// or https://" },
        { status: 400 }
      );
    }

    await pool.query(
      `UPDATE learning_resources
       SET type = ?, title = ?, description = ?, subject = ?, url = ?, status = ?
       WHERE id = ?`,
      [type, title, description, subject, url, status, id]
    );

    const [rows] = await pool.query<ResourceRow[]>("SELECT * FROM learning_resources WHERE id = ?", [id]);
    return NextResponse.json({ success: true, resource: mapRow(rows[0]) });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    const facultyId = searchParams.get("facultyId")?.trim();
    if (!id || !facultyId) {
      return NextResponse.json({ success: false, message: "Missing id or facultyId." }, { status: 400 });
    }
    const pool = await getPool();
    await pool.query("DELETE FROM learning_resources WHERE id = ? AND faculty_id = ?", [id, facultyId]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
