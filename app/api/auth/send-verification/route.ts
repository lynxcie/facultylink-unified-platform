import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, studentId, department, role } = body;

    if (!email || !name) {
      return NextResponse.json(
        { success: false, message: "Missing required fields (name, email)." },
        { status: 400 }
      );
    }

    // 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Resolve public base URL automatically on Vercel, custom domain, or localhost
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
    const idLabel = role === "faculty" ? "Employee ID:" : "Student ID:";

    // FacultyLink Branded HTML Email Template
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Welcome to FacultyLink</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1F2937;">
          <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
            <!-- Header -->
            <tr>
              <td style="background-color: #556830; padding: 24px 32px; text-align: left; border-bottom: 3px solid #8DA654;">
                <table width="100%" border="0" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="display: inline-block; background-color: #FFFFFF; color: #556830; font-weight: 900; font-size: 16px; padding: 6px 12px; border-radius: 8px; border: 2px solid #B9CA96;">FL</span>
                    </td>
                    <td style="padding-left: 14px;">
                      <div style="color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">FacultyLink</div>
                      <div style="color: #DCE8BE; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">Academic Support Platform</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding: 32px;">
                <h1 style="color: #556830; font-size: 20px; font-weight: 700; margin-top: 0; margin-bottom: 8px;">
                  Welcome to FacultyLink, ${name}!
                </h1>
                <p style="color: #4B5563; font-size: 14px; line-height: 1.6; margin-top: 0; margin-bottom: 20px;">
                  Your ${role || "student"} account has been registered on the <strong>Integrated Faculty-Based Learning and Training Management System</strong>.
                </p>

                <!-- Account Summary Box -->
                <div style="background-color: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
                  <div style="font-size: 12px; font-weight: bold; color: #667B3A; text-transform: uppercase; margin-bottom: 12px; border-bottom: 1px solid #DCFCE7; padding-bottom: 6px;">
                    Account Profile Details
                  </div>
                  <table width="100%" style="font-size: 13px; color: #1F2937;">
                    <tr>
                      <td style="color: #6B7280; padding: 4px 0; width: 40%;">Full Name:</td>
                      <td style="font-weight: 600; padding: 4px 0;">${name}</td>
                    </tr>
                    <tr>
                      <td style="color: #6B7280; padding: 4px 0;">${idLabel}</td>
                      <td style="font-weight: 600; padding: 4px 0;">${studentId || "—"}</td>
                    </tr>
                    <tr>
                      <td style="color: #6B7280; padding: 4px 0;">Email Address:</td>
                      <td style="font-weight: 600; padding: 4px 0; color: #556830;">${email}</td>
                    </tr>
                    <tr>
                      <td style="color: #6B7280; padding: 4px 0;">Department:</td>
                      <td style="font-weight: 600; padding: 4px 0;">${department || "College of Computer Studies - IT"}</td>
                    </tr>
                  </table>
                </div>

                <!-- Verification Code -->
                <div style="text-align: center; margin-bottom: 28px;">
                  <div style="font-size: 12px; color: #6B7280; margin-bottom: 8px;">Your 6-Digit Verification Code</div>
                  <div style="display: inline-block; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #556830; background-color: #F1F5F9; padding: 10px 24px; border-radius: 10px; border: 1px dashed #94A3B8;">
                    ${verificationCode}
                  </div>
                </div>

                <div style="text-align: center; margin-bottom: 20px;">
                  <a href="${loginUrl}" style="display: inline-block; background-color: #556830; color: #FFFFFF; font-size: 14px; font-weight: bold; text-decoration: none; padding: 12px 28px; border-radius: 10px; box-shadow: 0 2px 4px rgba(20, 83, 45, 0.2);">
                    Sign In to FacultyLink Portal &rarr;
                  </a>
                </div>

                <p style="color: #9CA3AF; font-size: 12px; line-height: 1.5; margin-bottom: 0;">
                  If you did not request this registration, please contact your university system administrator immediately.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 18px 32px; font-size: 11px; color: #64748B; text-align: center;">
                <strong>FacultyLink Academic Support System</strong><br>
                Integrated Academic Support Platform &bull; Prototype Deployment
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    // Log for local developer audit
    console.log(`[AUTH] Verification code generated for ${email}: ${verificationCode}`);

    // 0. SMTP relay (e.g. Brevo SMTP key) via nodemailer
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const fromEmail = process.env.SMTP_FROM_EMAIL;
      if (!fromEmail) {
        return NextResponse.json({
          success: false,
          service: "smtp",
          message:
            "SMTP_FROM_EMAIL is empty in .env.local. Set it to the sender email you verified in Brevo.",
        });
      }
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: false,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        const info = await transporter.sendMail({
          from: `"${process.env.SMTP_FROM_NAME || "FacultyLink"}" <${fromEmail}>`,
          to: email,
          subject: "Welcome to FacultyLink — Account Verification Code",
          html: emailHtml,
        });
        return NextResponse.json({
          success: true,
          service: "smtp",
          message: `Verification code sent to ${email}.`,
          id: info.messageId,
          verificationCode,
        });
      } catch (smtpError: unknown) {
        return NextResponse.json({
          success: false,
          service: "smtp",
          message: `SMTP send failed: ${
            smtpError instanceof Error ? smtpError.message : "unknown error"
          }`,
        });
      }
    }

    // 1. Check if Brevo (Sendinblue) API Key is configured in environment (delivers to any domain without custom DNS)
    const brevoApiKey = process.env.BREVO_API_KEY;
    if (brevoApiKey) {
      const brevoSenderEmail = process.env.BREVO_SENDER_EMAIL || "facultylink.system@gmail.com";
      const brevoSenderName = process.env.BREVO_SENDER_NAME || "FacultyLink Academic Portal";

      const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoApiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: brevoSenderName, email: brevoSenderEmail },
          to: [{ email, name }],
          subject: "Welcome to FacultyLink — Account Verification Code",
          htmlContent: emailHtml,
        }),
      });

      const brevoData = await brevoResponse.json();

      if (!brevoResponse.ok) {
        return NextResponse.json({
          success: false,
          service: "brevo",
          message: brevoData.message || "Failed to send email via Brevo.",
          error: brevoData,
        });
      }

      return NextResponse.json({
        success: true,
        service: "brevo",
        message: `Verification code successfully sent to ${email}!`,
        id: brevoData.messageId,
        verificationCode,
      });
    }

    // 2. Check if Resend API Key is configured in environment
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "FacultyLink <onboarding@resend.dev>",
          to: [email],
          subject: "Welcome to FacultyLink — Account Verification & Confirmation",
          html: emailHtml,
        }),
      });

      const resendData = await resendResponse.json();

      if (!resendResponse.ok) {
        return NextResponse.json({
          success: false,
          service: "resend",
          message: resendData.message || "Failed to send email via Resend.",
          error: resendData,
        });
      }

      return NextResponse.json({
        success: true,
        service: "resend",
        message: `Verification email dispatched directly to ${email}!`,
        id: resendData.id,
        verificationCode,
      });
    }

    // 3. Default: If no external mailer is configured, return simulation status
    return NextResponse.json({
      success: true,
      service: "local-simulation",
      message: `Verification code sent to ${email} (Simulation Mode - connect BREVO_API_KEY or RESEND_API_KEY in .env.local for live internet delivery).`,
      verificationCode,
      preview: {
        to: email,
        subject: "Welcome to FacultyLink — Account Verification & Confirmation",
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json(
      { success: false, message: errorMessage },
      { status: 500 }
    );
  }
}
