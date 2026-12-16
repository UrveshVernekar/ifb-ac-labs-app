import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const specialId = Number(id);
    if (!specialId || isNaN(specialId)) {
      return NextResponse.json({ error: "Invalid special request ID" }, { status: 400 });
    }

    const rows = await query<any[]>(
      `SELECT sr.*, lf.facility_code, lf.facility_name, u.full_name AS created_by_name, rd.full_name AS rd_approver_name
       FROM special_request sr
       LEFT JOIN lab_facility lf ON sr.facility_id = lf.id
       LEFT JOIN user_master u ON sr.created_by = u.id
       LEFT JOIN user_master rd ON sr.rd_approver_id = rd.id
       WHERE sr.id = ? AND sr.active = 1`,
      [specialId]
    );
    if (!rows.length) {
      return NextResponse.json({ error: "Special request not found" }, { status: 404 });
    }
    const sr = rows[0];

    const facIds = sr.facility_ids
      ? String(sr.facility_ids)
          .split(",")
          .map((s: string) => Number(s.trim()))
          .filter((n: number) => !isNaN(n) && n > 0)
      : [Number(sr.facility_id)];

    const [approvals, attachments, overlappingBlocks] = await Promise.all([
      query<any[]>(
        `SELECT sra.*, u.full_name AS approver_name
         FROM special_request_approval sra
         LEFT JOIN user_master u ON sra.approver_id = u.id
         WHERE sra.special_request_id = ? AND sra.active = 1
         ORDER BY sra.cycle_number ASC, sra.id ASC`,
        [specialId]
      ),
      query<any[]>(
        `SELECT id, special_request_id, file_name, original_name, mime_type, file_size, created_at
         FROM special_request_attachment
         WHERE special_request_id = ? AND active = 1
         ORDER BY id ASC`,
        [specialId]
      ),
      facIds.length > 0
        ? query<any[]>(
            `SELECT sb.id, sb.title, sb.facility_id, lf.facility_code, sb.planned_start, sb.planned_end, sb.status
             FROM schedule_block sb
             LEFT JOIN lab_facility lf ON sb.facility_id = lf.id
             WHERE sb.active = 1
               AND sb.facility_id IN (${facIds.join(",")})
               AND sb.status NOT IN ('completed', 'cancelled')
               AND sb.planned_start < ?
               AND sb.planned_end > ?`,
            [sr.end_time, sr.start_time]
          )
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      ...sr,
      facility_ids_list: facIds,
      approvals,
      attachments,
      impact_blocks: overlappingBlocks,
    });
  } catch (error: any) {
    console.error("Error fetching special request:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch special request" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const specialId = Number(id);
    if (!specialId || isNaN(specialId)) {
      return NextResponse.json({ error: "Invalid special request ID" }, { status: 400 });
    }

    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const auth = token ? await verifyJwtToken(token) : null;
    const body = await req.json();
    const actingUserId = auth?.userId || Number(body.user_id || 1);

    const userRows = await query<any[]>(
      `SELECT u.id, rm.role_code
       FROM user_master u
       LEFT JOIN lab_user_role lur ON u.id = lur.user_id
       LEFT JOIN role_master rm ON lur.role_id = rm.id
       WHERE u.id = ? AND u.active = 1
       LIMIT 1`,
      [actingUserId]
    );
    const actingRole = auth?.roleCode || userRows[0]?.role_code;

    const srRows = await query<any[]>(
      `SELECT * FROM special_request WHERE id = ? AND active = 1 LIMIT 1`,
      [specialId]
    );
    if (!srRows.length) {
      return NextResponse.json({ error: "Special request not found" }, { status: 404 });
    }
    const sr = srRows[0];

    const { action } = body;

    if (action === "evaluate") {
      const { approval_id, decision, comment = "" } = body;
      if (!["approved", "returned", "rejected"].includes(decision)) {
        return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
      }
      if ((decision === "returned" || decision === "rejected") && !String(comment).trim()) {
        return NextResponse.json({ error: "Comment is mandatory for return/rejection" }, { status: 400 });
      }
      if (sr.state !== "PENDING") {
        return NextResponse.json({ error: "Special request is not pending approval" }, { status: 400 });
      }

      const pendingRows = await query<any[]>(
        `SELECT * FROM special_request_approval
         WHERE special_request_id = ? AND decision = 'pending' AND active = 1
         ORDER BY id ASC`,
        [specialId]
      );

      let targetRow = approval_id
        ? pendingRows.find((r) => Number(r.id) === Number(approval_id))
        : pendingRows.find((r) =>
            actingRole === "SUPER_ADMIN"
              ? true
              : r.role_code === actingRole
          );

      if (!targetRow) {
        return NextResponse.json({ error: "No matching pending approval found for your role" }, { status: 403 });
      }

      if (actingRole !== "SUPER_ADMIN" && targetRow.role_code !== actingRole) {
        return NextResponse.json({ error: "You are not authorized for this approval stage" }, { status: 403 });
      }

      if (
        targetRow.role_code === "RD" &&
        sr.rd_approver_id &&
        actingRole !== "SUPER_ADMIN" &&
        Number(actingUserId) !== Number(sr.rd_approver_id)
      ) {
        return NextResponse.json(
          { error: "Only the assigned R&D Engineer can evaluate this special request" },
          { status: 403 }
        );
      }

      await query(
        `UPDATE special_request_approval
         SET decision = ?, comment = ?, approver_id = ?, action_timestamp = NOW()
         WHERE id = ?`,
        [decision, String(comment).trim() || null, actingUserId, targetRow.id]
      );

      if (decision === "rejected" || decision === "returned") {
        const nextState = decision === "rejected" ? "REJECTED" : "RETURNED";
        await query(
          `UPDATE special_request SET state = ?, updated_by = ? WHERE id = ?`,
          [nextState, actingUserId, specialId]
        );
      } else {
        const remaining = await query<any[]>(
          `SELECT id FROM special_request_approval
           WHERE special_request_id = ? AND cycle_number = ? AND decision != 'approved' AND active = 1`,
          [specialId, targetRow.cycle_number]
        );
        if (remaining.length === 0) {
          await query(
            `UPDATE special_request SET state = 'APPROVED', updated_by = ? WHERE id = ?`,
            [actingUserId, specialId]
          );
        }
      }

      return NextResponse.json({ success: true, message: `Special request ${decision}.` });
    }

    if (action === "place_on_calendar") {
      if (actingRole !== "INC" && actingRole !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Only Lab Incharge or Super Admin can place special requests on the calendar" },
          { status: 403 }
        );
      }
      if (sr.state !== "APPROVED") {
        return NextResponse.json(
          { error: "Special request must be approved by QA HOD and R&D before placing on calendar" },
          { status: 400 }
        );
      }

      const lockBlock = body.lock !== false;
      const facIds = sr.facility_ids
        ? String(sr.facility_ids)
            .split(",")
            .map((s: string) => Number(s.trim()))
            .filter((n: number) => !isNaN(n) && n > 0)
        : [Number(sr.facility_id)];

      const blockTitle = `${sr.special_no} · ${sr.request_type}`;
      const blockStatus = lockBlock ? "locked" : "planned";

      for (const fid of facIds) {
        await query(
          `INSERT INTO schedule_block (
            lab_id, facility_id, block_kind, special_request_id, title,
            planned_start, planned_end, base_end, status, is_locked, scheduling_mode, created_by
          ) VALUES (?, ?, 'special', ?, ?, ?, ?, ?, ?, ?, 'manual', ?)`,
          [
            sr.lab_id,
            fid,
            specialId,
            blockTitle.slice(0, 150),
            sr.start_time,
            sr.end_time,
            sr.end_time,
            blockStatus,
            lockBlock ? 1 : 0,
            actingUserId,
          ]
        );
      }

      await query(
        `UPDATE special_request SET state = 'PLACED', updated_by = ? WHERE id = ?`,
        [actingUserId, specialId]
      );

      return NextResponse.json({
        success: true,
        message: `${sr.special_no} placed on Master Calendar${lockBlock ? " (locked)" : ""}.`,
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    console.error("Error updating special request:", error);
    return NextResponse.json({ error: error.message || "Failed to update special request" }, { status: 500 });
  }
}
