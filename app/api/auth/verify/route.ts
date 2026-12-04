import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { getPool, isDbConfigured } from "@/lib/db";

const MAX_ATTEMPTS = 5;

interface CodeRow extends RowDataPacket {
  email: string;
  code: string;
  expires_at: number | string;
  attempts: number;
}

/** Verifies the 6-digit email code on the server and only then marks the account as verified. */
export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, code: "INVALID_INPUT", message: "Enter the 6-digit verification code sent to your email." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [rows] = await pool.query<CodeRow[]>(
      "SELECT email, code, expires_at, attempts FROM email_verification_codes WHERE email = ? LIMIT 1",
      [email]
    );
    const record = rows[0];

    if (!record) {
      return NextResponse.json(
        { success: false, code: "NO_CODE", message: "No active verification code. Please request a new code." },
        { status: 400 }
      );
    }

    if (Date.now() > Number(record.expires_at)) {
      await pool.query("DELETE FROM email_verification_codes WHERE email = ?", [email]);
      return NextResponse.json(
        { success: false, code: "EXPIRED_CODE", message: "This code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (Number(record.attempts) >= MAX_ATTEMPTS) {
      await pool.query("DELETE FROM email_verification_codes WHERE email = ?", [email]);
      return NextResponse.json(
        { success: false, code: "TOO_MANY_ATTEMPTS", message: "Too many incorrect attempts. Please request a new code." },
        { status: 429 }
      );
    }

    if (record.code !== code) {
      await pool.query("UPDATE email_verification_codes SET attempts = attempts + 1 WHERE email = ?", [email]);
      const left = MAX_ATTEMPTS - (Number(record.attempts) + 1);
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_CODE",
          message: `Invalid code. ${left > 0 ? `${left} attempt${left === 1 ? "" : "s"} left.` : "Please request a new code."}`,
        },
        { status: 400 }
      );
    }

    await pool.query("UPDATE users SET is_verified = 1 WHERE email = ?", [email]);
    await pool.query("DELETE FROM email_verification_codes WHERE email = ?", [email]);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
