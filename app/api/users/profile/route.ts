import { NextResponse } from "next/server";
import { getPool, isDbConfigured } from "@/lib/db";
import { generateSalt, hashPassword } from "@/lib/cryptoSecurity";

export async function PATCH(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", message: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const department = String(body.department || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Full name is required." },
        { status: 400 }
      );
    }
    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const updates: string[] = ["name = ?"];
    const values: (string | number)[] = [name];

    if (department) {
      updates.push("department = ?");
      values.push(department);
    }
    if (typeof body.bio === "string") {
      updates.push("bio = ?");
      values.push(body.bio.trim());
    }
    if (typeof body.subjects === "string") {
      updates.push("subjects = ?");
      values.push(body.subjects.trim());
    }
    if (typeof body.expertise === "string") {
      updates.push("expertise = ?");
      values.push(body.expertise.trim());
    }
    if (typeof body.qualifications === "string") {
      updates.push("qualifications = ?");
      values.push(body.qualifications.trim());
    }
    if (typeof body.isPublic === "boolean") {
      updates.push("is_public = ?");
      values.push(body.isPublic ? 1 : 0);
    }

    if (newPassword) {
      const salt = generateSalt();
      const hash = await hashPassword(newPassword, salt);
      updates.push("password_hash = ?", "password_salt = ?");
      values.push(hash, salt);
    }

    const pool = await getPool();
    if (id) {
      values.push(id);
      await pool.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);

      // Keep denormalized display names in sync across all related tables
      await Promise.all([
        pool.query("UPDATE faculty_slots SET faculty_name = ? WHERE faculty_id = ?", [name, id]),
        pool.query("UPDATE consultation_requests SET faculty_name = ? WHERE faculty_id = ?", [name, id]),
        pool.query("UPDATE consultation_requests SET student_name = ? WHERE student_id = ?", [name, id]),
        pool.query("UPDATE consultation_messages SET sender_name = ? WHERE sender_id = ?", [name, id]),
        pool.query("UPDATE learning_resources SET faculty_name = ? WHERE faculty_id = ?", [name, id]),
        pool.query("UPDATE learning_assessments SET faculty_name = ? WHERE faculty_id = ?", [name, id]),
        pool.query("UPDATE assessment_attempts SET faculty_name = ? WHERE faculty_id = ?", [name, id]),
        pool.query("UPDATE assessment_attempts SET student_name = ? WHERE student_id = ?", [name, id]),
      ]);
    } else if (email) {
      values.push(email);
      await pool.query(`UPDATE users SET ${updates.join(", ")} WHERE email = ?`, values);
    }

    return NextResponse.json({
      success: true,
      updated: { name, department, passwordChanged: Boolean(newPassword) },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Database error",
      },
      { status: 500 }
    );
  }
}
