import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { getPool, isDbConfigured } from "@/lib/db";
import { generateSalt, hashPassword } from "@/lib/cryptoSecurity";

const MAX_ATTEMPTS = 5;

interface ResetCodeRow extends RowDataPacket {
  email: string;
  code: string;
  expires_at: number | string;
  attempts: number;
}

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", message: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, message: "Email and 6-digit security code are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [rows] = await pool.query<ResetCodeRow[]>(
      "SELECT email, code, expires_at, attempts FROM password_reset_codes WHERE email = ? LIMIT 1",
      [email]
    );
    const record = rows[0];

    if (!record) {
      return NextResponse.json(
        { success: false, code: "INVALID_CODE", message: "Invalid or expired security code. Please request a new code." },
        { status: 400 }
      );
    }

    if (Date.now() > Number(record.expires_at)) {
      await pool.query("DELETE FROM password_reset_codes WHERE email = ?", [email]);
      return NextResponse.json(
        { success: false, code: "EXPIRED_CODE", message: "This security code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (Number(record.attempts) >= MAX_ATTEMPTS) {
      await pool.query("DELETE FROM password_reset_codes WHERE email = ?", [email]);
      return NextResponse.json(
        { success: false, code: "TOO_MANY_ATTEMPTS", message: "Too many incorrect attempts. Please request a new code." },
        { status: 429 }
      );
    }

    if (record.code !== code) {
      await pool.query("UPDATE password_reset_codes SET attempts = attempts + 1 WHERE email = ?", [email]);
      const left = MAX_ATTEMPTS - (Number(record.attempts) + 1);
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_CODE",
          message: `Invalid 6-digit security code. ${left > 0 ? `${left} attempt${left === 1 ? "" : "s"} left.` : "Please request a new code."}`,
        },
        { status: 400 }
      );
    }

    const newSalt = generateSalt();
    const newHash = await hashPassword(newPassword, newSalt);

    await pool.query("UPDATE users SET password_hash = ?, password_salt = ? WHERE email = ?", [
      newHash,
      newSalt,
      email,
    ]);

    // One-time use: delete the code so it cannot be replayed
    await pool.query("DELETE FROM password_reset_codes WHERE email = ?", [email]);

    return NextResponse.json({
      success: true,
      message: "Password updated successfully! You can now sign in with your new password.",
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Could not reset password." },
      { status: 500 }
    );
  }
}
