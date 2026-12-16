import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

function getIstDateStamp(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60 * 1000);
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const mm = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(ist.getUTCFullYear()).slice(-2);
  return `${dd}${mm}${yy}`;
}

function toMysqlDateTime(val: string): string {
  if (!val) return "";
  // Accept ISO local "2026-12-08T12:30" or "2026-12-08 12:30:00"
  const clean = val.trim().replace("T", " ");
  return clean.length === 16 ? `${clean}:00` : clean.slice(0, 19);
}

export async function GET(req: NextRequest) {
  try {
    const labId = Number(req.nextUrl.searchParams.get("labId") || 1);

    const rows = await query<any[]>(
      `
      SELECT
        sr.*,
        lf.facility_code,
        lf.facility_name,
        u.full_name AS created_by_name,
        rd.full_name AS rd_approver_name,
        tr.request_no AS linked_request_no,
        (SELECT sb.id FROM schedule_block sb WHERE sb.special_request_id = sr.id AND sb.active = 1 LIMIT 1) AS block_id
      FROM special_request sr
      LEFT JOIN lab_facility lf ON sr.facility_id = lf.id
      LEFT JOIN user_master u ON sr.created_by = u.id
      LEFT JOIN user_master rd ON sr.rd_approver_id = rd.id
      LEFT JOIN test_request tr ON sr.linked_request_id = tr.id
      WHERE sr.lab_id = ? AND sr.active = 1
      ORDER BY sr.id DESC
      `,
      [labId]
    );

    if (rows.length === 0) {
      return NextResponse.json([]);
    }

    const ids = rows.map((r) => Number(r.id));
    const idList = ids.join(",");

    const [approvals, attachments, facilities] = await Promise.all([
      query<any[]>(
        `SELECT sra.*, u.full_name AS approver_name
         FROM special_request_approval sra
         LEFT JOIN user_master u ON sra.approver_id = u.id
         WHERE sra.special_request_id IN (${idList}) AND sra.active = 1
         ORDER BY sra.cycle_number ASC, sra.id ASC`
      ),
      query<any[]>(
        `SELECT id, special_request_id, file_name, original_name, mime_type, file_size, created_at
         FROM special_request_attachment
         WHERE special_request_id IN (${idList}) AND active = 1
         ORDER BY id ASC`
      ),
      query<any[]>(`SELECT id, facility_code, facility_name FROM lab_facility WHERE active = 1`),
    ]);

    const facMap = new Map<number, any>(facilities.map((f) => [Number(f.id), f]));
    const apprMap = new Map<number, any[]>();
    for (const a of approvals) {
      const list = apprMap.get(Number(a.special_request_id)) || [];
      list.push(a);
      apprMap.set(Number(a.special_request_id), list);
    }

    const attMap = new Map<number, any[]>();
    for (const att of attachments) {
      const list = attMap.get(Number(att.special_request_id)) || [];
      list.push(att);
      attMap.set(Number(att.special_request_id), list);
    }

    const enriched = rows.map((r) => {
      const fIds = r.facility_ids
        ? String(r.facility_ids)
            .split(",")
            .map((s: string) => Number(s.trim()))
            .filter((n: number) => !isNaN(n) && n > 0)
        : [Number(r.facility_id)];

      const facNames = fIds
        .map((fid: number) => facMap.get(fid)?.facility_name || facMap.get(fid)?.facility_code)
        .filter(Boolean);

      return {
        ...r,
        facility_ids_list: fIds,
        facility_label: facNames.length > 1 ? facNames.join(" + ") : facNames[0] || r.facility_name,
        approvals: apprMap.get(Number(r.id)) || [],
        attachments: attMap.get(Number(r.id)) || [],
      };
    });

    return NextResponse.json(enriched);
  } catch (error: any) {
    console.error("Error fetching special requests:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch special requests" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const auth = token ? await verifyJwtToken(token) : null;
    const body = await req.json();

    const userId = auth?.userId || Number(body.user_id || 1);
    const labId = Number(body.lab_id || 1);
    const {
      request_type,
      facility_ids,
      start_time,
      end_time,
      reason,
      urgency = "Normal",
      linked_request_id = null,
      linked_test_ids = null,
      rd_approver_id = null,
    } = body;

    if (!request_type || !start_time || !end_time || !reason?.trim()) {
      return NextResponse.json(
        { error: "Type, start time, end time, and reason are required." },
        { status: 400 }
      );
    }

    const parsedFacIds: number[] = Array.isArray(facility_ids)
      ? facility_ids.map(Number).filter((n) => !isNaN(n) && n > 0)
      : String(facility_ids || "")
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => !isNaN(n) && n > 0);

    if (parsedFacIds.length === 0) {
      return NextResponse.json({ error: "Select at least one lab / line." }, { status: 400 });
    }

    const primaryFacilityId = parsedFacIds[0];
    const startMysql = toMysqlDateTime(start_time);
    const endMysql = toMysqlDateTime(end_time);

    if (endMysql <= startMysql) {
      return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
    }

    // Generate SPL/AC/DDMMYY/NNNNN
    const dateStamp = getIstDateStamp();
    const seqRows = await query<any[]>(
      `SELECT COUNT(*) AS cnt FROM special_request WHERE lab_id = ?`,
      [labId]
    );
    const nextNum = Number(seqRows[0]?.cnt || 0) + 1;
    const specialNo = `SPL/AC/${dateStamp}/${String(nextNum).padStart(5, "0")}`;

    const linkedTestIdsStr = Array.isArray(linked_test_ids)
      ? linked_test_ids.filter(Boolean).join(",")
      : linked_test_ids
        ? String(linked_test_ids)
        : null;

    const insertRes: any = await query(
      `INSERT INTO special_request (
        lab_id, special_no, request_type, facility_id, facility_ids,
        start_time, end_time, reason, urgency, linked_request_id, linked_test_ids,
        rd_approver_id, state, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        labId,
        specialNo,
        request_type,
        primaryFacilityId,
        parsedFacIds.join(","),
        startMysql,
        endMysql,
        reason.trim(),
        urgency,
        linked_request_id ? Number(linked_request_id) : null,
        linkedTestIdsStr || null,
        rd_approver_id ? Number(rd_approver_id) : null,
        userId,
      ]
    );

    const specialId = Number(insertRes.insertId);

    // Find default HOD and RD approvers
    const [hodRows, rdRows] = await Promise.all([
      query<any[]>(
        `SELECT u.id FROM user_master u JOIN lab_user_role lur ON u.id = lur.user_id JOIN role_master rm ON lur.role_id = rm.id WHERE rm.role_code = 'HOD' AND u.active = 1 ORDER BY u.id ASC LIMIT 1`
      ),
      rd_approver_id
        ? query<any[]>(`SELECT id FROM user_master WHERE id = ? AND active = 1 LIMIT 1`, [Number(rd_approver_id)])
        : query<any[]>(
            `SELECT u.id FROM user_master u JOIN lab_user_role lur ON u.id = lur.user_id JOIN role_master rm ON lur.role_id = rm.id WHERE rm.role_code = 'RD' AND u.active = 1 ORDER BY u.id ASC LIMIT 1`
          ),
    ]);

    const hodId = hodRows[0]?.id || null;
    const rdId = rdRows[0]?.id || null;

    await query(
      `INSERT INTO special_request_approval (special_request_id, cycle_number, role_code, approver_id, decision, created_by)
       VALUES (?, 1, 'HOD', ?, 'pending', ?), (?, 1, 'RD', ?, 'pending', ?)`,
      [specialId, hodId, userId, specialId, rdId, userId]
    );

    // Create in-app notifications for HOD & RD
    for (const targetUid of [hodId, rdId].filter(Boolean)) {
      await query(
        `INSERT INTO user_notification (user_id, title, message, severity, link_url, created_by)
         VALUES (?, ?, ?, 'warning', '/approvals', ?)`,
        [
          targetUid,
          `Special Request Approval: ${specialNo}`,
          `${request_type} (${urgency}) requires your approval.`,
          userId,
        ]
      ).catch(() => {});
    }

    return NextResponse.json(
      { success: true, id: specialId, special_no: specialNo },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating special request:", error);
    return NextResponse.json({ error: error.message || "Failed to create special request" }, { status: 500 });
  }
}
