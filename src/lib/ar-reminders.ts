import { query } from "@/lib/db";
import { sendMail, buildAdvanceRequestEmail, AuditTrailEntry } from "@/lib/mailer";

function formatIst(val: any): string {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function summarizeActionDetails(raw: any): string {
  if (!raw) return "—";
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (parsed.message) return String(parsed.message);
    if (parsed.comment) return String(parsed.comment);
    if (parsed.tests) return `Tests: ${parsed.tests}`;
    return JSON.stringify(parsed);
  } catch {
    return String(raw);
  }
}

export async function fetchRequestAuditTrail(requestId: number): Promise<AuditTrailEntry[]> {
  const [auditRows, approvalRows] = await Promise.all([
    query<any[]>(
      `SELECT al.action_name, al.action_details, al.created_at, u.full_name AS actor_name
       FROM audit_log al
       LEFT JOIN user_master u ON al.user_id = u.id
       WHERE al.entity_name = 'test_request' AND al.entity_id = ?
       ORDER BY al.created_at ASC, al.id ASC`,
      [requestId]
    ),
    query<any[]>(
      `SELECT rah.role_code, rah.decision, rah.comment, rah.action_timestamp, rah.created_at, u.full_name AS actor_name
       FROM request_approval_history rah
       LEFT JOIN user_master u ON rah.approver_id = u.id
       WHERE rah.request_id = ? AND rah.active = 1
       ORDER BY rah.cycle_number ASC, rah.id ASC`,
      [requestId]
    ),
  ]);

  const entries: Array<{ sortMs: number; entry: AuditTrailEntry }> = [];

  for (const a of auditRows) {
    const ts = a.created_at;
    entries.push({
      sortMs: ts ? new Date(ts).getTime() : 0,
      entry: {
        timestamp: formatIst(ts),
        actor: a.actor_name || "System",
        action: String(a.action_name || "EVENT").replace(/_/g, " "),
        details: summarizeActionDetails(a.action_details),
      },
    });
  }

  for (const r of approvalRows) {
    const ts = r.action_timestamp || r.created_at;
    const roleLabel =
      r.role_code === "HOD" ? "QA HOD" : r.role_code === "RD" ? "R&D Engineer" : r.role_code === "LOG" ? "Logistics" : r.role_code;
    entries.push({
      sortMs: ts ? new Date(ts).getTime() : 0,
      entry: {
        timestamp: formatIst(ts),
        actor: r.actor_name || roleLabel,
        action: `${roleLabel} (${String(r.decision).toUpperCase()})`,
        details: r.comment ? String(r.comment) : r.decision === "pending" ? "Awaiting review" : "Approved",
      },
    });
  }

  entries.sort((a, b) => a.sortMs - b.sortMs);
  return entries.map((e) => e.entry);
}

export async function processDueAdvanceRequestReminders(): Promise<{ checked: number; notified: number }> {
  const dueRows = await query<any[]>(
    `
    SELECT
      tr.id,
      tr.request_no,
      tr.state,
      tr.event_type,
      tr.purpose,
      tr.requestor_id,
      tr.ar_notify_days,
      u.full_name AS requestor_name,
      u.email AS requestor_email,
      MIN(sb.planned_start) AS next_start
    FROM test_request tr
    JOIN user_master u ON tr.requestor_id = u.id
    JOIN test_request_item tri ON tri.request_id = tr.id AND tri.active = 1
    JOIN schedule_block sb ON sb.request_item_id = tri.id AND sb.active = 1 AND sb.status NOT IN ('completed', 'cancelled')
    WHERE tr.active = 1
      AND tr.is_advance_request = 1
      AND tr.ar_details_completed = 0
      AND tr.ar_notify_method = 'auto'
      AND tr.ar_notify_days IN (3, 5, 7)
      AND tr.ar_notified_at IS NULL
    GROUP BY tr.id, tr.request_no, tr.state, tr.event_type, tr.purpose, tr.requestor_id, tr.ar_notify_days, u.full_name, u.email
    HAVING next_start <= DATE_ADD(NOW(), INTERVAL tr.ar_notify_days DAY)
    `
  );

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    `http://localhost:${process.env.PORT || 5050}`;

  let notified = 0;
  for (const row of dueRows) {
    const startStr = row.next_start
      ? new Date(row.next_start).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
      : "Upcoming";

    let emailSent = false;
    let emailError: string | null = null;
    if (row.requestor_email) {
      const auditTrail = await fetchRequestAuditTrail(Number(row.id));
      const { html, text, attachments } = buildAdvanceRequestEmail({
        requestNo: row.request_no,
        requestorName: row.requestor_name,
        state: row.state,
        eventType: row.event_type,
        purpose: row.purpose,
        scheduledStartStr: startStr,
        daysNotice: Number(row.ar_notify_days),
        requestUrl: `${baseUrl}/requests/${row.id}`,
        auditTrail,
      });

      const mailRes = await sendMail({
        to: row.requestor_email,
        subject: `Reminder (${row.ar_notify_days}d): Complete Machine Details for ${row.request_no}`,
        text,
        html,
        attachments,
      });
      emailSent = mailRes.sent;
      emailError = mailRes.error || null;
    }

    await query(
      `INSERT INTO test_request_ar_notification_log
       (request_id, notify_type, sent_by, recipient_email, email_sent, error_message, sent_at)
       VALUES (?, 'auto', NULL, ?, ?, ?, NOW())`,
      [row.id, row.requestor_email || null, emailSent ? 1 : 0, emailError]
    ).catch(() => {});

    await query(`UPDATE test_request SET ar_notified_at = NOW() WHERE id = ?`, [row.id]);
    await query(
      `INSERT INTO user_notification (user_id, title, message, severity, link_url, created_by)
       VALUES (?, ?, ?, 'warning', ?, ?)`,
      [
        row.requestor_id,
        `Advance Request Reminder: ${row.request_no}`,
        `Test scheduled on ${startStr}. Please enter Model, Serial Numbers, and Reservation details.`,
        `/requests/${row.id}`,
        row.requestor_id,
      ]
    ).catch(() => {});

    notified++;
  }

  return { checked: dueRows.length, notified };
}
