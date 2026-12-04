import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import type { RowDataPacket } from "mysql2";
import { getPool, isDbConfigured } from "@/lib/db";
import { brandedEmail, escapeHtml, maskEmail, resolveAppBaseUrl, sendMail } from "@/lib/mailer";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_SECONDS = 30;

interface UserRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  id_number: string;
  department: string;
  role: "student" | "faculty" | "admin";
  is_verified: number;
}

/**
 * Sends a 6-digit email verification code to an existing, not-yet-verified account.
 * The code is stored in MySQL and verified on the server (POST /api/auth/verify) —
 * it is never returned to the browser when a real email provider is configured.
 */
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

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, message: "A valid email address is required." },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const [rows] = await pool.query<UserRow[]>(
      "SELECT id, name, email, id_number, department, role, is_verified FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { success: false, code: "NOT_FOUND", message: "No registered account found for this email." },
        { status: 404 }
      );
    }
    if (user.is_verified) {
      return NextResponse.json(
        { success: false, code: "ALREADY_VERIFIED", message: "This account is already verified. Please sign in." },
        { status: 400 }
      );
    }

    // Resend cooldown to prevent email flooding
    const [recent] = await pool.query<(RowDataPacket & { age: number })[]>(
      "SELECT TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age FROM email_verification_codes WHERE email = ? LIMIT 1",
      [user.email]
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

    const code = randomInt(100000, 1000000).toString();
    await pool.query(
      `INSERT INTO email_verification_codes (email, code, expires_at, attempts)
       VALUES (?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE code = VALUES(code), expires_at = VALUES(expires_at), attempts = 0, created_at = CURRENT_TIMESTAMP`,
      [user.email, code, Date.now() + CODE_TTL_MS]
    );

    const idLabel = user.role === "faculty" ? "Employee ID" : "Student ID";
    const html = brandedEmail({
      heading: `Welcome to FacultyLink, ${user.name}!`,
      subtitle: "Academic Support Platform",
      bodyHtml: `Your ${escapeHtml(user.role)} account (<strong>${escapeHtml(user.email)}</strong>, ${idLabel} <strong>${escapeHtml(
        user.id_number
      )}</strong>, ${escapeHtml(user.department)}) has been registered. Enter the code below to verify your email.`,
      code,
      codeLabel: "Your 6-Digit Verification Code (expires in 15 minutes)",
      ctaUrl: `${resolveAppBaseUrl(request.url)}/facultylink/login`,
      ctaLabel: "Sign In to FacultyLink Portal",
      footerNote:
        "If you did not request this registration, you can safely ignore this email — the account will stay unverified.",
    });

    const mail = await sendMail({
      to: user.email,
      toName: user.name,
      subject: "FacultyLink — Your Email Verification Code",
      html,
    });

    if (!mail.ok) {
      return NextResponse.json(
        { success: false, service: mail.service, message: mail.message || "Could not send the verification email." },
        { status: 502 }
      );
    }

    if (mail.service === "local-simulation") {
      // Development only: no mail provider configured, so the code is shown on screen.
      return NextResponse.json({
        success: true,
        service: mail.service,
        message: `No email provider is configured (simulation mode). Your verification code is ${code}.`,
        verificationCode: code,
      });
    }

    return NextResponse.json({
      success: true,
      service: mail.service,
      message: `A 6-digit verification code was sent to ${maskEmail(user.email)}. Check your inbox (or spam folder).`,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Unknown server error" },
      { status: 500 }
    );
  }
}
