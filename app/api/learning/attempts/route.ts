import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export interface DbAssessmentAttempt {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  studentId: string;
  studentName: string;
  facultyId: string;
  facultyName: string;
  score: string;
  completedAt: string;
}

interface AttemptRow extends RowDataPacket {
  id: string;
  assessment_id: string;
  assessment_title: string;
  student_id: string;
  student_name: string;
  faculty_id: string;
  faculty_name: string;
  score: string;
  completed_at: Date | string;
}

interface AssessmentRow extends RowDataPacket {
  id: string;
  faculty_id: string;
  faculty_name: string;
  title: string;
  questions: string;
}

function mapRow(r: AttemptRow): DbAssessmentAttempt {
  return {
    id: r.id,
    assessmentId: r.assessment_id,
    assessmentTitle: r.assessment_title,
    studentId: r.student_id,
    studentName: r.student_name,
    facultyId: r.faculty_id,
    facultyName: r.faculty_name,
    score: r.score,
    completedAt: r.completed_at instanceof Date ? r.completed_at.toISOString() : String(r.completed_at),
  };
}

function notConfigured() {
  return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", attempts: [] }, { status: 503 });
}

function fail(error: unknown) {
  return NextResponse.json(
    { success: false, message: error instanceof Error ? error.message : "Database error" },
    { status: 500 }
  );
}

/**
 * GET /api/learning/attempts
 *  ?studentId=… -> that student's latest attempt per assessment
 *  ?facultyId=… -> every student attempt on that faculty's assessments
 */
export async function GET(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId")?.trim();
    const facultyId = searchParams.get("facultyId")?.trim();
    const pool = await getPool();

    let rows: AttemptRow[];
    if (studentId) {
      [rows] = await pool.query<AttemptRow[]>(
        "SELECT * FROM assessment_attempts WHERE student_id = ? ORDER BY completed_at DESC",
        [studentId]
      );
    } else if (facultyId) {
      [rows] = await pool.query<AttemptRow[]>(
        "SELECT * FROM assessment_attempts WHERE faculty_id = ? ORDER BY completed_at DESC",
        [facultyId]
      );
    } else {
      return NextResponse.json(
        { success: false, message: "studentId or facultyId is required.", attempts: [] },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, attempts: rows.map(mapRow) });
  } catch (error) {
    return fail(error);
  }
}

/**
 * POST /api/learning/attempts
 * Body: { assessmentId, studentId, studentName, answers: number[] }
 * The score is calculated on the server from the stored correct answers and saved (latest attempt wins).
 */
export async function POST(request: Request) {
  if (!isDbConfigured()) return notConfigured();

  try {
    const body = await request.json();
    const assessmentId = String(body.assessmentId || "").trim();
    const studentId = String(body.studentId || "").trim();
    const studentName = String(body.studentName || "Student").trim();
    const answers: number[] = Array.isArray(body.answers) ? body.answers.map((a: unknown) => Number(a)) : [];

    if (!assessmentId || !studentId) {
      return NextResponse.json(
        { success: false, message: "Missing assessmentId or studentId." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [found] = await pool.query<AssessmentRow[]>(
      "SELECT id, faculty_id, faculty_name, title, questions FROM learning_assessments WHERE id = ? LIMIT 1",
      [assessmentId]
    );
    const assessment = found[0];
    if (!assessment) {
      return NextResponse.json(
        { success: false, message: "This assessment is no longer available." },
        { status: 404 }
      );
    }

    // Verify the student has completed a consultation with this faculty member
    const [completedCheck] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM consultation_requests
       WHERE student_id = ? AND faculty_id = ? AND status = 'Completed'
       LIMIT 1`,
      [studentId, assessment.faculty_id]
    );
    if (completedCheck.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You can only take this assessment after completing a consultation with this faculty member.",
        },
        { status: 403 }
      );
    }

    let questions: { correctAnswer: number }[] = [];
    try {
      questions = JSON.parse(assessment.questions);
    } catch {
      questions = [];
    }

    const total = questions.length;
    const correctAnswers = questions.map((q) => q.correctAnswer);
    const correct = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.correctAnswer ? 1 : 0), 0);
    const score = `${correct}/${total}`;

    await pool.query(
      `INSERT INTO assessment_attempts
        (id, assessment_id, assessment_title, student_id, student_name, faculty_id, faculty_name, score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         score = VALUES(score),
         student_name = VALUES(student_name),
         assessment_title = VALUES(assessment_title),
         completed_at = CURRENT_TIMESTAMP`,
      [
        `att-${randomUUID()}`,
        assessmentId,
        assessment.title,
        studentId,
        studentName,
        assessment.faculty_id,
        assessment.faculty_name,
        score,
      ]
    );

    return NextResponse.json({ success: true, score, correct, total, correctAnswers });
  } catch (error) {
    return fail(error);
  }
}
