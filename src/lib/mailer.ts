import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";

export interface MailAttachment {
  filename: string;
  path: string;
  cid?: string;
}

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: MailAttachment[];
}

export async function sendMail(opts: SendMailOptions): Promise<{ sent: boolean; error?: string }> {
  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT || 587);
  const user = process.env.MAIL_USERNAME;
  const pass = process.env.MAIL_PASSWORD;
  const useTls = String(process.env.MAIL_TLS || "true").toLowerCase() === "true";
  const authTimeout = Number(process.env.MAIL_AUTH_TIMEOUT || 30000);

  if (!host || !user || !pass) {
    return { sent: false, error: "Mail server environment variables are not configured." };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: useTls && port !== 465,
      auth: {
        user,
        pass,
      },
      connectionTimeout: authTimeout,
      greetingTimeout: authTimeout,
      socketTimeout: authTimeout,
      tls: {
        rejectUnauthorized: false,
      },
    });

    await transporter.sendMail({
      from: `"IFB DQA Labs Portal" <${user}>`,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html || opts.text.replace(/\n/g, "<br/>"),
      attachments: opts.attachments,
    });

    return { sent: true };
  } catch (err: any) {
    console.error("[Mailer] Failed to send email:", err);
    return { sent: false, error: err?.message || "Failed to send email" };
  }
}

export interface AuditTrailEntry {
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface ArReminderEmailParams {
  requestNo: string;
  requestorName: string;
  state: string;
  eventType?: string | null;
  purpose?: string | null;
  scheduledStartStr: string;
  daysNotice?: number | null;
  requestUrl: string;
  auditTrail: AuditTrailEntry[];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildAdvanceRequestEmail(params: ArReminderEmailParams): {
  html: string;
  text: string;
  attachments: MailAttachment[];
} {
  const logoPath = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public", "images", "IFB.png");
  const hasLogo = fs.existsSync(logoPath);
  const attachments: MailAttachment[] = hasLogo
    ? [{ filename: "IFB.png", path: logoPath, cid: "ifb-logo" }]
    : [];

  const auditRowsHtml =
    params.auditTrail.length > 0
      ? params.auditTrail
          .map(
            (e, idx) => `
          <tr style="background-color:${idx % 2 === 0 ? "#ffffff" : "#f8fafc"};">
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:Consolas,monospace;font-size:11px;color:#475569;white-space:nowrap;">${escapeHtml(e.timestamp)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(e.action)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#334155;">${escapeHtml(e.actor)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#475569;">${escapeHtml(e.details)}</td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="4" style="padding:10px;text-align:center;color:#64748b;font-size:12px;">No audit events recorded yet.</td></tr>`;

  const noticeBadge = params.daysNotice
    ? `AUTO REMINDER · ${params.daysNotice} DAYS BEFORE SCHEDULE`
    : `ACTION REQUIRED · ADVANCE REQUEST`;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#0e7490 100%);padding:20px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle">
                    ${
                      hasLogo
                        ? `<img src="cid:ifb-logo" alt="IFB" height="32" style="display:block;height:32px;width:auto;background:#ffffff;padding:4px 8px;border-radius:6px;" />`
                        : `<span style="color:#ffffff;font-weight:800;font-size:20px;letter-spacing:1px;">IFB</span>`
                    }
                  </td>
                  <td align="right" valign="middle">
                    <div style="color:#e0f2fe;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;">DQA Quality Assurance Portal</div>
                    <div style="color:#ffffff;font-size:13px;font-weight:600;margin-top:2px;">AC Testing Laboratories</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:24px;">
              <div style="display:inline-block;background-color:#fef3c7;color:#92400e;border:1px solid #fde68a;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;letter-spacing:0.4px;margin-bottom:14px;">
                ${noticeBadge}
              </div>

              <h1 style="margin:0 0 8px 0;font-size:20px;font-weight:700;color:#0f172a;">
                Machine &amp; Reservation Details Required
              </h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#334155;">
                Hello <strong>${escapeHtml(params.requestorName)}</strong>,<br/>
                Your Advance Test Request <strong style="color:#0e7490;font-family:Consolas,monospace;">${escapeHtml(params.requestNo)}</strong> is scheduled for testing. Please enter the pending machine &amp; reservation details so <strong>Logistics Approval</strong> can be triggered before testing begins.
              </p>

              <!-- Summary Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
                      <tr>
                        <td style="padding:4px 0;color:#64748b;width:160px;">Request No.</td>
                        <td style="padding:4px 0;font-weight:700;font-family:Consolas,monospace;color:#0f172a;">${escapeHtml(params.requestNo)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#64748b;">Current Status</td>
                        <td style="padding:4px 0;font-weight:600;color:#0369a1;">${escapeHtml(params.state)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#64748b;">Scheduled Test Window</td>
                        <td style="padding:4px 0;font-weight:600;color:#0f172a;">${escapeHtml(params.scheduledStartStr)}</td>
                      </tr>
                      ${
                        params.eventType
                          ? `<tr><td style="padding:4px 0;color:#64748b;">Event / Stage</td><td style="padding:4px 0;color:#0f172a;">${escapeHtml(params.eventType)}</td></tr>`
                          : ""
                      }
                      ${
                        params.purpose
                          ? `<tr><td style="padding:4px 0;color:#64748b;">Purpose</td><td style="padding:4px 0;color:#0f172a;">${escapeHtml(params.purpose)}</td></tr>`
                          : ""
                      }
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Action Checklist -->
              <div style="background-color:#eef2ff;border-left:4px solid #4f46e5;padding:12px 16px;border-radius:0 8px 8px 0;margin-bottom:22px;">
                <div style="font-size:12px;font-weight:700;color:#312e81;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">
                  Required Information to Complete
                </div>
                <ul style="margin:0;padding-left:18px;font-size:13px;color:#1e1b4b;line-height:1.6;">
                  <li><strong>Model No. &amp; Model Name</strong> (and Product Make)</li>
                  <li><strong>Machine Serial Numbers</strong> (IDU &amp; ODU for each sample)</li>
                  <li><strong>Unit Reservation No. &amp; Reservation Date</strong></li>
                </ul>
              </div>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 22px auto;">
                <tr>
                  <td align="center" style="border-radius:8px;background-color:#0e7490;">
                    <a href="${escapeHtml(params.requestUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">
                      Open Test Request &amp; Enter Details &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 24px 0;text-align:center;font-size:11px;color:#64748b;">
                Direct link: <a href="${escapeHtml(params.requestUrl)}" style="color:#0e7490;word-break:break-all;">${escapeHtml(params.requestUrl)}</a>
              </p>

              <!-- Audit Trail -->
              <div style="margin-top:8px;">
                <div style="font-size:12px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:8px;">
                  Test Request Audit Trail
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;border-collapse:collapse;">
                  <thead>
                    <tr style="background-color:#f1f5f9;">
                      <th align="left" style="padding:8px 10px;font-size:11px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0;">Time (IST)</th>
                      <th align="left" style="padding:8px 10px;font-size:11px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0;">Action</th>
                      <th align="left" style="padding:8px 10px;font-size:11px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0;">By</th>
                      <th align="left" style="padding:8px 10px;font-size:11px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0;">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${auditRowsHtml}
                  </tbody>
                </table>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;">
              This is an automated notification from <strong>IFB AC DQA Labs Portal</strong>. Please do not reply directly to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Hello ${params.requestorName},`,
    ``,
    `Your Advance Test Request ${params.requestNo} (${params.state}) is scheduled for ${params.scheduledStartStr}.`,
    `Please enter Model No., Model Name, IDU/ODU Serial Numbers, Unit Reservation No., and Reservation Date so Logistics Approval can proceed.`,
    ``,
    `Open Test Request: ${params.requestUrl}`,
    ``,
    `--- Audit Trail ---`,
    ...params.auditTrail.map((e) => `[${e.timestamp}] ${e.action} (${e.actor}): ${e.details}`),
  ].join("\n");

  return { html, text, attachments };
}
