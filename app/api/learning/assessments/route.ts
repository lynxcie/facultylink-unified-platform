import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface DbAssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  /** Only included for the owning faculty; stripped for students (scored on the server). */
  correctAnswer?: number;
}

export interface DbLearningAssessment {
  id: string;
  facultyId: string;
  facultyAuthor: string;
  subject: string;
  title: string;
  description: string;
  questionCount: number;
  questions: DbAssessmentQuestion[];
  createdAt: string;
}

interface AssessmentRow extends RowDataPacket {
  id: string;
  faculty_id: string;
  faculty_name: string;
  subject: string;
  title: string;
  description: string | null;
  questions: string;
  created_at: Date | string;
}

function parseQuestions(raw: string): DbAssessmentQuestion[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DbAssessmentQuestion[]) : [];
  } catch {
    return [];
  }
}

function mapRow(r: AssessmentRow, includeAnswers: boolean): DbLearningAssessment {
  const questions = parseQuestions(r.questions).map((q) =>
    includeAnswers
      ? q
      : { id: q.id, question: q.question, options: q.options }
  );
  return {
    id: r.id,
    facultyId: r.faculty_id,
    facultyAuthor: r.faculty_name,
    subject: r.subject,
    title: r.title,
    description: r.description || "",
    questionCount: questions.length,
    questions,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

function notConfigured() {
  return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", assessments: [] }, { status: 503 });
}

function fail(error: unknown) {
  return NextResponse.json(
    { success: false, message: error instanceof Error ? error.message : "Database error" },
    { status: 500 }
  );
}

/**
 * GET /api/learning/assessments
 *  ?facultyId=…  -> the faculty's own assessments (with correct answers)
 *  ?studentId=…  -> assessments from faculty this student has an active request with (answers hidden)
 */
export async function GET(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const { searchParams } = new URL(request.url);
    const facultyId = searchParams.get("facultyId")?.trim();
    const studentId = searchParams.get("studentId")?.trim();
    const pool = await getPool();

    if (facultyId) {
      const [rows] = await pool.query<AssessmentRow[]>(
        "SELECT * FROM learning_assessments WHERE faculty_id = ? ORDER BY created_at DESC",
        [facultyId]
      );
      return NextResponse.json({ success: true, assessments: rows.map((r) => mapRow(r, true)) });
    }

    if (studentId) {
      // Assessments unlock only after a consultation with that faculty member is Completed
      const [rows] = await pool.query<AssessmentRow[]>(
        `SELECT a.* FROM learning_assessments a
         WHERE a.faculty_id IN (
           SELECT DISTINCT faculty_id FROM consultation_requests
           WHERE student_id = ? AND status = 'Completed'
         )
         ORDER BY a.created_at DESC`,
        [studentId]
      );
      return NextResponse.json({ success: true, assessments: rows.map((r) => mapRow(r, false)) });
    }

    return NextResponse.json(
      { success: false, message: "facultyId or studentId is required.", assessments: [] },
      { status: 400 }
    );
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
    const subject = String(body.subject || "").trim();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const rawQuestions = Array.isArray(body.questions) ? body.questions : [];

    const questions: DbAssessmentQuestion[] = rawQuestions
      .map((q: { question?: string; options?: string[]; correctAnswer?: number }, idx: number) => ({
        id: `q-${idx + 1}-${randomUUID().slice(0, 8)}`,
        question: String(q.question || "").trim(),
        options: (Array.isArray(q.options) ? q.options : []).map((o) => String(o).trim()),
        correctAnswer: Number(q.correctAnswer),
      }))
      .filter((q: DbAssessmentQuestion) => q.question && q.options.length >= 2);

    if (!facultyId || !subject || !title || questions.length === 0) {
      return NextResponse.json(
        { success: false, message: "Title, subject, and at least one valid question are required." },
        { status: 400 }
      );
    }
    for (const q of questions) {
      if (
        !Number.isInteger(q.correctAnswer) ||
        (q.correctAnswer as number) < 0 ||
        (q.correctAnswer as number) >= q.options.length
      ) {
        return NextResponse.json(
          { success: false, message: "Each question needs a valid correct answer." },
          { status: 400 }
        );
      }
    }

    const pool = await getPool();
    const id = `as-${randomUUID()}`;
    await pool.query(
      `INSERT INTO learning_assessments
        (id, faculty_id, faculty_name, subject, title, description, questions)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, facultyId, facultyName, subject, title, description, JSON.stringify(questions)]
    );

    const [rows] = await pool.query<AssessmentRow[]>("SELECT * FROM learning_assessments WHERE id = ?", [id]);
    return NextResponse.json({ success: true, assessment: mapRow(rows[0], true) });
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
    const [delResult] = await pool.query<ResultSetHeader>(
      "DELETE FROM learning_assessments WHERE id = ? AND faculty_id = ?",
      [id, facultyId]
    );
    if (delResult.affectedRows > 0) {
      await pool.query("DELETE FROM assessment_attempts WHERE assessment_id = ?", [id]);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
