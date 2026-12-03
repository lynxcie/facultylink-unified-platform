import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import nodemailer from "nodemailer";
import type { RowDataPacket } from "mysql2";
import { getPool, isDbConfigured, normalizeIdNumber, DbUserRow } from "@/lib/db";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}*@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(local.length - 2, 5))}@${domain}`;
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
        {
          success: false,
          code: "NOT_FOUND",
          message: "No account found with that email or ID number.",
        },
        { status: 404 }
      );
    }

    if (user.is_active === 0) {
      return NextResponse.json(
        {
          success: false,
          code: "DEACTIVATED",
          message: "This account has been deactivated by an administrator.",
        },
        { status: 403 }
      );
    }

    // Generate cryptographically secure 6-digit code valid for 15 minutes
    const resetCode = randomInt(100000, 1000000).toString();
    const expiresAt = Date.now() + 15 * 60 * 1000;

    await pool.query(
      `INSERT INTO password_reset_codes (email, code, expires_at)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE code = VALUES(code), expires_at = VALUES(expires_at), created_at = CURRENT_TIMESTAMP`,
      [user.email.toLowerCase(), resetCode, expiresAt]
    );

    const requestOrigin = (() => {
      try {
        return new URL(request.url).origin;
      } catch {
        return "http://localhost:3000";
      }
    })();
    const appBaseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : requestOrigin || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"))
    ).replace(/\/+$/, "");
    const loginUrl = `${appBaseUrl}/facultylink/login`;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>FacultyLink Password Reset Code</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1F2937;">
          <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
            <tr>
              <td style="background-color: #556830; padding: 24px 32px; text-align: left; border-bottom: 3px solid #8DA654;">
                <table width="100%" border="0" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="display: inline-block; background-color: #FFFFFF; color: #556830; font-weight: 900; font-size: 16px; padding: 6px 12px; border-radius: 8px; border: 2px solid #B9CA96;">FL</span>
                    </td>
                    <td style="padding-left: 14px;">
                      <div style="color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">FacultyLink</div>
                      <div style="color: #DCE8BE; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">Account Security &amp; Password Reset</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding: 32px;">
                <h1 style="color: #556830; font-size: 20px; font-weight: 700; margin-top: 0; margin-bottom: 8px;">
                  Password Reset Request
                </h1>
                <p style="color: #4B5563; font-size: 14px; line-height: 1.6; margin-top: 0; margin-bottom: 20px;">
                  Hello <strong>${user.name}</strong>, we received a request to reset the password for your FacultyLink account (<strong>${user.email}</strong>). Enter the 6-digit security code below to choose a new password.
                </p>

                <div style="text-align: center; margin-bottom: 24px;">
                  <div style="font-size: 12px; color: #6B7280; margin-bottom: 8px;">Your 6-Digit Security Code (Expires in 15 minutes)</div>
                  <div style="display: inline-block; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #556830; background-color: #F4F7EC; padding: 12px 26px; border-radius: 10px; border: 1px dashed #8DA654;">
                    ${resetCode}
                  </div>
                </div>

                <div style="text-align: center; margin-bottom: 20px;">
                  <a href="${loginUrl}" style="display: inline-block; background-color: #556830; color: #FFFFFF; font-size: 14px; font-weight: bold; text-decoration: none; padding: 12px 28px; border-radius: 10px;">
                    Return to FacultyLink Sign In &rarr;
                  </a>
                </div>

                <p style="color: #9CA3AF; font-size: 12px; line-height: 1.5; margin-bottom: 0;">
                  If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 18px 32px; font-size: 11px; color: #64748B; text-align: center;">
                <strong>FacultyLink Academic Support System</strong><br>
                Integrated Academic Support Platform
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    console.log(`[AUTH] Password reset code generated for ${user.email}`);

    // 0. SMTP relay (Brevo SMTP) via nodemailer
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM_EMAIL) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: false,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        await transporter.sendMail({
          from: `"${process.env.SMTP_FROM_NAME || "FacultyLink"}" <${process.env.SMTP_FROM_EMAIL}>`,
          to: user.email,
          subject: "FacultyLink — Password Reset Security Code",
          html: emailHtml,
        });
        return NextResponse.json({
          success: true,
          service: "smtp",
          email: user.email,
          maskedEmail: maskEmail(user.email),
          message: `A 6-digit security code was sent to ${maskEmail(user.email)}. Check your inbox (or spam folder).`,
        });
      } catch (smtpError: unknown) {
        return NextResponse.json(
          {
            success: false,
            service: "smtp",
            message: `Could not send reset email: ${
              smtpError instanceof Error ? smtpError.message : "SMTP error"
            }`,
          },
          { status: 500 }
        );
      }
    }

    // 1. Brevo HTTP API fallback
    if (process.env.BREVO_API_KEY) {
      const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: {
            name: process.env.BREVO_SENDER_NAME || "FacultyLink Academic Portal",
            email: process.env.BREVO_SENDER_EMAIL || "facultylink.system@gmail.com",
          },
          to: [{ email: user.email, name: user.name }],
          subject: "FacultyLink — Password Reset Security Code",
          htmlContent: emailHtml,
        }),
      });
      if (!brevoResponse.ok) {
        const brevoData = await brevoResponse.json().catch(() => null);
        return NextResponse.json(
          {
            success: false,
            service: "brevo",
            message: brevoData?.message || "Failed to send password reset email via Brevo.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json({
        success: true,
        service: "brevo",
        email: user.email,
        maskedEmail: maskEmail(user.email),
        message: `A 6-digit security code was sent to ${maskEmail(user.email)}. Check your inbox (or spam folder).`,
      });
    }

    // 2. Resend API fallback
    if (process.env.RESEND_API_KEY) {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "FacultyLink <onboarding@resend.dev>",
          to: [user.email],
          subject: "FacultyLink — Password Reset Security Code",
          html: emailHtml,
        }),
      });
      if (!resendResponse.ok) {
        const resendData = await resendResponse.json().catch(() => null);
        return NextResponse.json(
          {
            success: false,
            service: "resend",
            message: resendData?.message || "Failed to send password reset email via Resend.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json({
        success: true,
        service: "resend",
        email: user.email,
        maskedEmail: maskEmail(user.email),
        message: `A 6-digit security code was sent to ${maskEmail(user.email)}. Check your inbox (or spam folder).`,
      });
    }

    // 3. Local fallback if no mail provider is configured
    return NextResponse.json({
      success: true,
      service: "local-simulation",
      email: user.email,
      maskedEmail: maskEmail(user.email),
      message: `No email provider configured. Use this local reset code for ${maskEmail(user.email)}: ${resetCode}`,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Could not process password reset request.",
      },
      { status: 500 }
    );
  }
}
