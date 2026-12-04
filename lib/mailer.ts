import nodemailer from "nodemailer";

/** Escapes user-controlled text before it is placed inside an HTML email. */
export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}*@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(local.length - 2, 5))}@${domain}`;
}

/** Resolves the public site URL (custom domain, Vercel production URL, request origin, or localhost). */
export function resolveAppBaseUrl(requestUrl: string): string {
  const requestOrigin = (() => {
    try {
      return new URL(requestUrl).origin;
    } catch {
      return "http://localhost:3000";
    }
  })();
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : requestOrigin)
  ).replace(/\/+$/, "");
}

export interface MailResult {
  ok: boolean;
  service: "smtp" | "brevo" | "resend" | "local-simulation";
  message?: string;
}

/**
 * Sends an email through the first configured provider:
 * SMTP relay (Brevo SMTP) → Brevo HTTP API → Resend. Falls back to "local-simulation" when none is configured.
 */
export async function sendMail(opts: {
  to: string;
  toName?: string;
  subject: string;
  html: string;
}): Promise<MailResult> {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const fromEmail = process.env.SMTP_FROM_EMAIL;
    if (!fromEmail) {
      return {
        ok: false,
        service: "smtp",
        message: "SMTP_FROM_EMAIL is not set. Set it to a sender email verified with your mail provider.",
      };
    }
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || "FacultyLink"}" <${fromEmail}>`,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
      });
      return { ok: true, service: "smtp" };
    } catch (err: unknown) {
      return {
        ok: false,
        service: "smtp",
        message: `Email send failed: ${err instanceof Error ? err.message : "SMTP error"}`,
      };
    }
  }

  if (process.env.BREVO_API_KEY) {
    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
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
          to: [{ email: opts.to, name: opts.toName || opts.to }],
          subject: opts.subject,
          htmlContent: opts.html,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        return { ok: false, service: "brevo", message: data?.message || "Failed to send email via Brevo." };
      }
      return { ok: true, service: "brevo" };
    } catch (err: unknown) {
      return {
        ok: false,
        service: "brevo",
        message: err instanceof Error ? err.message : "Brevo request failed.",
      };
    }
  }

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "FacultyLink <onboarding@resend.dev>",
          to: [opts.to],
          subject: opts.subject,
          html: opts.html,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        return { ok: false, service: "resend", message: data?.message || "Failed to send email via Resend." };
      }
      return { ok: true, service: "resend" };
    } catch (err: unknown) {
      return {
        ok: false,
        service: "resend",
        message: err instanceof Error ? err.message : "Resend request failed.",
      };
    }
  }

  return { ok: true, service: "local-simulation" };
}

/** Shared FacultyLink branded email layout (Warm Olive). */
export function brandedEmail(opts: {
  heading: string;
  subtitle: string;
  bodyHtml: string;
  code: string;
  codeLabel: string;
  ctaUrl: string;
  ctaLabel: string;
  footerNote: string;
}): string {
  return `<!DOCTYPE html>
<html>
  <head><meta charset="utf-8"><title>${escapeHtml(opts.heading)}</title></head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1F2937;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden;">
      <tr>
        <td style="background-color: #556830; padding: 24px 32px; text-align: left; border-bottom: 3px solid #8DA654;">
          <table width="100%" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td><span style="display: inline-block; background-color: #FFFFFF; color: #556830; font-weight: 900; font-size: 16px; padding: 6px 12px; border-radius: 8px; border: 2px solid #B9CA96;">FL</span></td>
              <td style="padding-left: 14px;">
                <div style="color: #FFFFFF; font-size: 20px; font-weight: 800;">FacultyLink</div>
                <div style="color: #DCE8BE; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">${escapeHtml(opts.subtitle)}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding: 32px;">
          <h1 style="color: #556830; font-size: 20px; font-weight: 700; margin-top: 0; margin-bottom: 8px;">${escapeHtml(opts.heading)}</h1>
          <p style="color: #4B5563; font-size: 14px; line-height: 1.6; margin-top: 0; margin-bottom: 20px;">${opts.bodyHtml}</p>
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="font-size: 12px; color: #6B7280; margin-bottom: 8px;">${escapeHtml(opts.codeLabel)}</div>
            <div style="display: inline-block; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #556830; background-color: #F4F7EC; padding: 12px 26px; border-radius: 10px; border: 1px dashed #8DA654;">${escapeHtml(opts.code)}</div>
          </div>
          <div style="text-align: center; margin-bottom: 20px;">
            <a href="${escapeHtml(opts.ctaUrl)}" style="display: inline-block; background-color: #556830; color: #FFFFFF; font-size: 14px; font-weight: bold; text-decoration: none; padding: 12px 28px; border-radius: 10px;">${escapeHtml(opts.ctaLabel)} &rarr;</a>
          </div>
          <p style="color: #9CA3AF; font-size: 12px; line-height: 1.5; margin-bottom: 0;">${escapeHtml(opts.footerNote)}</p>
        </td>
      </tr>
      <tr>
        <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 18px 32px; font-size: 11px; color: #64748B; text-align: center;">
          <strong>FacultyLink Academic Support System</strong><br>Integrated Academic Support Platform
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
