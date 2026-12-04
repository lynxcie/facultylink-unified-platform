import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import type { RowDataPacket } from "mysql2";
import { getPool, isDbConfigured, normalizeIdNumber, DbUserRow } from "@/lib/db";
import { brandedEmail, escapeHtml, maskEmail, resolveAppBaseUrl, sendMail } from "@/lib/mailer";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_SECONDS = 60;

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", message: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const query = String(body.emailOrId || "").trim().toLowerCase();

    if (!query) {
      return NextResponse.json(
        { success: false, message: "Please enter your university email or ID number." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [rows] = await pool.query<(DbUserRow & RowDataPacket)[]>(
      "SELECT * FROM users WHERE email = ? OR id_number_norm = ? OR SUBSTRING_INDEX(email, '@', 1) = ? LIMIT 1",
      [query, normalizeIdNumber(query), query]
    );
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { success: false, code: "NOT_FOUND", message: "No account found with that email or ID number." },
        { status: 404 }
      );
    }

    if (user.is_active === 0) {
      return NextResponse.json(
        { success: false, code: "DEACTIVATED", message: "This account has been deactivated by an administrator." },
        { status: 403 }
      );
    }

    // Resend cooldown to prevent email flooding
    const email = user.email.toLowerCase();
    const [recent] = await pool.query<(RowDataPacket & { age: number })[]>(
      "SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM password_reset_codes WHERE email = ? LIMIT 1",
      [email]
    );
    if (recent[0] && Number(recent[0].age) < RESEND_COOLDOWN_SECONDS) {
      const wait = RESEND_COOLDOWN_SECONDS - Number(recent[0].age);
      return NextResponse.json(
        {
          success: false,
          code: "COOLDOWN",
          message: `Please wait ${wait} second${wait === 1 ? "" : "s"} before requesting another code.`,
        },
        { status: 429 }
      );
    }

    const resetCode = randomInt(100000, 1000000).toString();
    await pool.query(
      `INSERT INTO password_reset_codes (email, code, expires_at, attempts)
       VALUES (?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE code = VALUES(code), expires_at = VALUES(expires_at), attempts = 0, created_at = CURRENT_TIMESTAMP`,
      [email, resetCode, Date.now() + CODE_TTL_MS]
    );

    const html = brandedEmail({
      heading: "Password Reset Request",
      subtitle: "Account Security & Password Reset",
      bodyHtml: `Hello <strong>${escapeHtml(user.name)}</strong>, we received a request to reset the password for your FacultyLink account (<strong>${escapeHtml(
        user.email
      )}</strong>). Enter the 6-digit security code below to choose a new password.`,
      code: resetCode,
      codeLabel: "Your 6-Digit Security Code (expires in 15 minutes)",
      ctaUrl: `${resolveAppBaseUrl(request.url)}/facultylink/login`,
      ctaLabel: "Return to FacultyLink Sign In",
      footerNote:
        "If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.",
    });

    const mail = await sendMail({
      to: user.email,
      toName: user.name,
      subject: "FacultyLink — Password Reset Security Code",
      html,
    });

    if (!mail.ok) {
      return NextResponse.json(
        { success: false, service: mail.service, message: mail.message || "Could not send the reset email." },
        { status: 502 }
      );
    }

    if (mail.service === "local-simulation") {
      // Development only: no mail provider configured, so the code is shown on screen.
      return NextResponse.json({
        success: true,
        service: mail.service,
        email: user.email,
        maskedEmail: maskEmail(user.email),
        message: `No email provider is configured (simulation mode). Your reset code is ${resetCode}.`,
      });
    }

    return NextResponse.json({
      success: true,
      service: mail.service,
      email: user.email,
      maskedEmail: maskEmail(user.email),
      message: `A 6-digit security code was sent to ${maskEmail(user.email)}. Check your inbox (or spam folder).`,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Could not process password reset request." },
      { status: 500 }
    );
  }
}
