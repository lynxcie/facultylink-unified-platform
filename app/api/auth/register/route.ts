import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getPool, isDbConfigured, normalizeIdNumber, DbUserRow } from "@/lib/db";
import { generateSalt, hashPassword } from "@/lib/cryptoSecurity";
import { PRESET_DEMO_USERS } from "@/lib/presetUsers";
import type { RowDataPacket } from "mysql2";

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", message: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const idNumber = String(body.idNumber || "").trim();
    const department = String(body.department || "").trim();
    const role = body.role === "faculty" ? "faculty" : "student";
    const password = String(body.password || "");
    const subjects = typeof body.subjects === "string" ? body.subjects.trim() : null;
    const expertise = typeof body.expertise === "string" ? body.expertise.trim() : null;

    const errors: Record<string, string> = {};
    if (!name) errors.fullName = "Full name is required.";
    if (!idNumber) errors.idNumber = "Institutional ID number is required.";
    if (!email || !email.includes("@")) errors.email = "Please enter a valid email address.";
    if (password.length < 6) errors.password = "Password must be at least 6 characters.";
    if (Object.keys(errors).length) {
      return NextResponse.json({ success: false, code: "INVALID", errors }, { status: 400 });
    }

    const idNorm = normalizeIdNumber(idNumber);
    const dupErrors: Record<string, string> = {};

    // Built-in demo accounts are reserved
    for (const preset of Object.values(PRESET_DEMO_USERS)) {
      if (preset.email.toLowerCase() === email) {
        dupErrors.email = "This email address is already registered. Please sign in or use a different email.";
      }
      if (normalizeIdNumber(preset.idNumber) === idNorm) {
        dupErrors.idNumber = "This ID number is already registered. Please sign in or check your ID.";
      }
    }

    const pool = await getPool();
    const [rows] = await pool.query<(DbUserRow & RowDataPacket)[]>(
      "SELECT * FROM users WHERE email = ? OR id_number_norm = ?",
      [email, idNorm]
    );

    let retryRowId: string | null = null;
    for (const row of rows) {
      const sameEmail = row.email === email;
      const sameId = row.id_number_norm === idNorm;
      if (sameEmail && sameId && !row.is_verified) {
        retryRowId = row.id; // same person retrying an unverified registration
        continue;
      }
      if (sameEmail) {
        dupErrors.email = "This email address is already registered. Please sign in or use a different email.";
      }
      if (sameId) {
        dupErrors.idNumber = `This ${role === "student" ? "student" : "employee"} ID number is already registered. Please sign in or check your ID.`;
      }
    }

    if (Object.keys(dupErrors).length) {
      return NextResponse.json({ success: false, code: "DUPLICATE", errors: dupErrors }, { status: 409 });
    }

    // Hash on the server: PBKDF2-SHA256 + random salt
    const salt = generateSalt();
    const hash = await hashPassword(password, salt);

    if (retryRowId) {
      await pool.query(
        "UPDATE users SET name=?, department=?, role=?, password_hash=?, password_salt=?, subjects=?, expertise=? WHERE id=?",
        [name, department, role, hash, salt, subjects, expertise, retryRowId]
      );
      return NextResponse.json({ success: true, user: { id: retryRowId, name, email, role, idNumber, department } });
    }

    const id = `usr-${randomUUID()}`;
    const initialApproved = role === "faculty" ? 0 : 1;
    try {
      await pool.query(
        `INSERT INTO users (id, name, email, id_number, id_number_norm, role, department, password_hash, password_salt, is_verified, is_active, is_approved, is_public, subjects, expertise)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, 1, ?, ?)`,
        [id, name, email, idNumber, idNorm, role, department, hash, salt, initialApproved, subjects, expertise]
      );
    } catch (e: unknown) {
      if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
        return NextResponse.json(
          {
            success: false,
            code: "DUPLICATE",
            errors: { email: "This email or ID number is already registered." },
          },
          { status: 409 }
        );
      }
      throw e;
    }

    return NextResponse.json({ success: true, user: { id, name, email, role, idNumber, department } });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        code: "DB_ERROR",
        message: error instanceof Error ? error.message : "Database error",
      },
      { status: 500 }
    );
  }
}
