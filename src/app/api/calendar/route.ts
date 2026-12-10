import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { parseIstDate, toIstSqlDatetime } from '@/lib/date';
import { AUTH_COOKIE_NAME, verifyJwtToken } from '@/lib/auth';

async function findNextAvailableSlot(facilityId: number, durationMinutes: number): Promise<string> {
  const activeBlocks: any[] = await query(
    `SELECT planned_start, planned_end
     FROM schedule_block
     WHERE facility_id = ?
       AND active = 1
       AND status NOT IN ('completed', 'cancelled')
       AND planned_end > NOW()
     ORDER BY planned_start ASC`,
    [facilityId]
  );

  const durMs = Math.max(30, durationMinutes) * 60 * 1000;
  let candidateStart = new Date();

  for (const b of activeBlocks) {
    const bStart = parseIstDate(b.planned_start);
    const bEnd = parseIstDate(b.planned_end);
    if (isNaN(bStart.getTime()) || isNaN(bEnd.getTime())) continue;

    const candidateEnd = new Date(candidateStart.getTime() + durMs);
    if (candidateStart < bEnd && candidateEnd > bStart) {
      candidateStart = new Date(bEnd.getTime() + 5 * 60 * 1000);
    }
  }

  return toIstSqlDatetime(candidateStart);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    // 1. Scheduled Blocks
    const rawBlocks: any[] = await query(`
      SELECT 
        sb.id, sb.id as block_id, sb.lab_id, sb.facility_id,
        lf.facility_code, lf.facility_name,
        sb.block_kind, sb.title,
        sb.planned_start, sb.planned_end, sb.base_end,
        sb.actual_start, sb.actual_end,
        sb.status, sb.is_locked, sb.scheduling_mode,
        u.id as technician_id, u.full_name as technician_name,
        tr.id as request_id, tr.request_no,
        req_u.full_name as requestor_name,
        pm.model_code, pm.model_name,
        tm.test_code, tm.execution_type,
        tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tri.ikit_length, tri.technician_remark, tri.decision as decision_comment,
        COALESCE(SUM(sdl.delay_minutes), 0) as total_delay_minutes,
        MAX(sdl.delay_reason) as delay_reason
      FROM schedule_block sb
      JOIN lab_facility lf ON sb.facility_id = lf.id
      LEFT JOIN user_master u ON sb.technician_id = u.id
      LEFT JOIN test_request_item tri ON sb.request_item_id = tri.id
      LEFT JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN test_request tr ON tri.request_id = tr.id
      LEFT JOIN user_master req_u ON tr.requestor_id = req_u.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      LEFT JOIN schedule_delay_log sdl ON sb.id = sdl.block_id AND sdl.active = 1
      WHERE sb.lab_id = ? AND sb.active = 1
      GROUP BY 
        sb.id, lf.facility_code, lf.facility_name, sb.scheduling_mode,
        u.id, u.full_name, tr.id, tr.request_no, req_u.full_name,
        pm.model_code, pm.model_name, tm.test_code, tm.execution_type,
        tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tri.ikit_length, tri.technician_remark, tri.decision
      ORDER BY sb.planned_start ASC
    `, [labId]);

    // Attach plan history, delay logs, and request attachments to each block
    const blockIds = rawBlocks.map((b) => Number(b.id));
    const requestIds = Array.from(new Set(rawBlocks.map((b) => Number(b.request_id)).filter(Boolean)));
    const historyMap = new Map<number, any[]>();
    const delayMap = new Map<number, any[]>();
    const attachmentMap = new Map<number, any[]>();

    if (blockIds.length > 0) {
      const placeholders = blockIds.map(() => '?').join(',');
      const histRows: any[] = await query(
        `SELECT sbh.*, u.full_name AS actor_name
         FROM schedule_block_history sbh
         LEFT JOIN user_master u ON sbh.created_by = u.id
         WHERE sbh.block_id IN (${placeholders})
         ORDER BY sbh.created_at DESC, sbh.id DESC`,
        blockIds
      );
      for (const h of histRows) {
        const list = historyMap.get(h.block_id) || [];
        list.push(h);
        historyMap.set(h.block_id, list);
      }

      const delayRows: any[] = await query(
        `SELECT sdl.*, u.full_name AS logged_by_name
         FROM schedule_delay_log sdl
         LEFT JOIN user_master u ON sdl.logged_by = u.id
         WHERE sdl.block_id IN (${placeholders}) AND sdl.active = 1
         ORDER BY sdl.logged_at DESC, sdl.id DESC`,
        blockIds
      );
      for (const d of delayRows) {
        const list = delayMap.get(d.block_id) || [];
        list.push(d);
        delayMap.set(d.block_id, list);
      }
    }

    if (requestIds.length > 0) {
      const reqPlaceholders = requestIds.map(() => '?').join(',');
      const attRows: any[] = await query(
        `SELECT id, request_id, file_name, original_name, mime_type, file_size, created_at
         FROM test_request_attachment
         WHERE request_id IN (${reqPlaceholders}) AND active = 1
         ORDER BY id ASC`,
        requestIds
      );
      for (const a of attRows) {
        const list = attachmentMap.get(a.request_id) || [];
        list.push(a);
        attachmentMap.set(a.request_id, list);
      }
    }

    const blocks = rawBlocks.map((b) => ({
      ...b,
      history: historyMap.get(b.id) || [],
      delays: delayMap.get(b.id) || [],
      attachments: b.request_id ? attachmentMap.get(b.request_id) || [] : [],
    }));

    // 2. Facilities
    const facilities = await query(`
      SELECT id, lab_id, facility_code, facility_name, facility_type, location_line, is_operational
      FROM lab_facility
      WHERE lab_id = ? AND active = 1
      ORDER BY id ASC
    `, [labId]);

    // 3. Lab Settings
    const settingsRows: any = await query(`
      SELECT id, lab_id, work_start_minute, work_end_minute, sunday_off, cascade_mode, auto_accept_prepone
      FROM lab_setting
      WHERE lab_id = ? AND active = 1
      LIMIT 1
    `, [labId]);
    const settings = settingsRows?.[0] || {
      work_start_minute: 480,
      work_end_minute: 1200,
      sunday_off: 1,
      cascade_mode: 'ripple',
      auto_accept_prepone: 1
    };

    // 4. Unscheduled Test Items
    const unscheduled = await query(`
      SELECT 
        tri.id as item_id, tri.request_id, tr.request_no, tr.state as request_state,
        pm.model_code, pm.model_name, tm.id as test_id, tm.test_code, tm.test_name,
        tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        (tm.run_minutes + tm.install_minutes + tm.condition_minutes + tm.buffer_minutes) as total_duration_minutes,
        GROUP_CONCAT(DISTINCT lf.facility_code ORDER BY lf.id ASC) as capable_facilities
      FROM test_request_item tri
      JOIN test_request tr ON tri.request_id = tr.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN facility_capability fc ON tm.id = fc.test_id
      LEFT JOIN lab_facility lf ON fc.facility_id = lf.id
      WHERE tri.status = 'unscheduled' 
        AND tr.lab_id = ?
        AND tr.state IN ('RECEIVED', 'SCHEDULED', 'IN_TESTING', 'TESTS_DONE', 'REAPPROVAL', 'APPROVED')
        AND tri.active = 1
      GROUP BY tri.id, tr.id, tr.request_no, tr.state, pm.model_code, pm.model_name, tm.id, tm.test_code, tm.test_name, tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes
      ORDER BY tr.id ASC, tri.id ASC
    `, [labId]);

    // 5. Delays (last 7 days)
    const delays = await query(`
      SELECT 
        sdl.id, sdl.block_id, sdl.delay_reason, sdl.delay_minutes, sdl.notes, sdl.logged_at,
        sb.title, lf.facility_code, lf.facility_name, u.full_name as logged_by_name
      FROM schedule_delay_log sdl
      JOIN schedule_block sb ON sdl.block_id = sb.id
      JOIN lab_facility lf ON sb.facility_id = lf.id
      LEFT JOIN user_master u ON sdl.logged_by = u.id
      WHERE sb.lab_id = ? AND sdl.active = 1
      ORDER BY sdl.logged_at DESC
      LIMIT 20
    `, [labId]);

    // 6. Technicians
    const technicians = await query(`
      SELECT u.id, u.full_name as name, u.email, rm.role_code
      FROM user_master u
      JOIN lab_user_role lur ON u.id = lur.user_id
      JOIN role_master rm ON lur.role_id = rm.id
      WHERE rm.role_code = 'TECH' AND u.active = 1
      ORDER BY u.id ASC
    `);

    return NextResponse.json({
      blocks,
      facilities,
      settings,
      unscheduled,
      delays,
      technicians,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    const authPayload = token ? await verifyJwtToken(token) : null;
    const actorUserId = authPayload?.userId || 1;

    const body = await request.json();
    const { action, item_id, request_id, facility_id, planned_start, technician_id = null, block_id } = body;

    if (action === "allot_item") {
      if (!item_id) {
        return NextResponse.json({ error: "item_id is required" }, { status: 400 });
      }

      // 1. Determine facility if not provided
      let targetFacilityId = facility_id;
      if (!targetFacilityId) {
        const caps: any[] = await query(
          `SELECT fc.facility_id FROM test_request_item tri JOIN facility_capability fc ON tri.test_id = fc.test_id WHERE tri.id = ? ORDER BY fc.facility_id ASC LIMIT 1`,
          [item_id]
        );
        targetFacilityId = caps?.[0]?.facility_id || 1;
      }

      // 2. Determine planned_start: earliest free slot on facility >= NOW() (IST)
      let startStr = planned_start ? toIstSqlDatetime(parseIstDate(planned_start)) : '';
      if (!startStr) {
        const durRows: any[] = await query(
          `SELECT (tm.run_minutes + tm.install_minutes + tm.condition_minutes + tm.buffer_minutes) AS dur
           FROM test_request_item tri JOIN test_master tm ON tri.test_id = tm.id
           WHERE tri.id = ? LIMIT 1`,
          [item_id]
        );
        const durMin = durRows?.[0]?.dur || 60;
        startStr = await findNextAvailableSlot(targetFacilityId, durMin);
      }

      await query(
        `CALL sp_allot_schedule_block(?, ?, ?, ?, 'auto', @bid, @pend)`,
        [item_id, targetFacilityId, startStr, technician_id]
      );

      const outRows: any[] = await query(`SELECT @bid as block_id, @pend as planned_end`);

      return NextResponse.json({
        success: true,
        message: "Test allotted successfully",
        block_id: outRows?.[0]?.block_id,
        planned_end: outRows?.[0]?.planned_end,
      });
    }

    if (action === "allot_all") {
      if (!request_id) {
        return NextResponse.json({ error: "request_id is required" }, { status: 400 });
      }

      // Fetch all unscheduled items for request
      const items: any[] = await query(
        `SELECT tri.id as item_id, tri.test_id, (tm.run_minutes + tm.install_minutes + tm.condition_minutes + tm.buffer_minutes) as dur FROM test_request_item tri JOIN test_master tm ON tri.test_id = tm.id WHERE tri.request_id = ? AND tri.status = 'unscheduled' AND tri.active = 1 ORDER BY tri.id ASC`,
        [request_id]
      );

      if (!items || items.length === 0) {
        return NextResponse.json({ error: "No unscheduled items found for this requisition" }, { status: 400 });
      }

      const allotted: any[] = [];
      for (const it of items) {
        // Find best capable facility
        const caps: any[] = await query(
          `SELECT fc.facility_id FROM facility_capability fc WHERE fc.test_id = ? ORDER BY fc.facility_id ASC`,
          [it.test_id]
        );
        const facId = caps?.[0]?.facility_id || 1;

        // Find earliest free slot on that facility (IST)
        const startStr = await findNextAvailableSlot(facId, it.dur || 60);

        await query(
          `CALL sp_allot_schedule_block(?, ?, ?, ?, 'auto', @bid, @pend)`,
          [it.item_id, facId, startStr, technician_id]
        );
        const out: any[] = await query(`SELECT @bid as block_id, @pend as planned_end`);
        allotted.push({ item_id: it.item_id, block_id: out?.[0]?.block_id, planned_end: out?.[0]?.planned_end });
      }

      return NextResponse.json({
        success: true,
        message: `Successfully allotted ${allotted.length} test(s) to laboratory chambers.`,
        allotted,
      });
    }

    if (action === "allot_custom") {
      const { items: allotItems, push = false, request_id } = body;
      if (!allotItems || !Array.isArray(allotItems) || allotItems.length === 0) {
        return NextResponse.json({ error: "No items specified for allotment" }, { status: 400 });
      }

      const createdBlocks: any[] = [];
      const affectedRequestIds = new Set<number>();
      if (request_id) affectedRequestIds.add(Number(request_id));

      for (const it of allotItems) {
        const { item_id, facility_code, technician_id = null, scheduling_mode = 'auto', extra } = it;
        const assignedTechId = technician_id ? Number(technician_id) : null;

        const itemRows: any[] = await query(
          `SELECT tri.id, tri.request_id, tri.ikit_length, tm.ikit_applicable, tm.test_name, tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes, tr.lab_id
           FROM test_request_item tri
           JOIN test_master tm ON tri.test_id = tm.id
           JOIN test_request tr ON tri.request_id = tr.id
           WHERE tri.id = ? AND tri.active = 1`,
          [item_id]
        );
        if (!itemRows.length) continue;
        const item = itemRows[0];
        affectedRequestIds.add(item.request_id);

        let totalMinutes = (item.run_minutes || 0) + (item.install_minutes || 0) + (item.condition_minutes || 0) + (item.buffer_minutes || 0);
        if (extra) {
          totalMinutes = (Number(extra.test) || 0) + (Number(extra.install) || 0) + (Number(extra.conditioning) || 0) + (Number(extra.buffer) || 0) + (Number(extra.other) || 0);
        }
        if (totalMinutes < 30) totalMinutes = 30;

        let targetFacilityIds: number[] = [];
        if (facility_code === 'K') {
          targetFacilityIds = [1];
        } else if (facility_code === 'H1') {
          targetFacilityIds = [2];
        } else if (facility_code === 'H2') {
          targetFacilityIds = [3];
        } else if (facility_code === 'P') {
          targetFacilityIds = [2, 3];
        } else if (it.facility_id) {
          targetFacilityIds = [Number(it.facility_id)];
        } else {
          targetFacilityIds = [1];
        }

        let startDt: Date;
        if (it.planned_start) {
          startDt = parseIstDate(it.planned_start);
        } else {
          startDt = new Date();
        }
        if (isNaN(startDt.getTime())) startDt = new Date();

        const endDt = new Date(startDt.getTime() + totalMinutes * 60 * 1000);
        const startSql = toIstSqlDatetime(startDt);
        const endSql = toIstSqlDatetime(endDt);

        if (push) {
          for (const facId of targetFacilityIds) {
            const lockedOverlaps: any[] = await query(
              `SELECT id, title
               FROM schedule_block
               WHERE facility_id = ? AND active = 1 AND is_locked = 1
                 AND status NOT IN ('completed', 'cancelled')
                 AND planned_start < ? AND planned_end > ?`,
              [facId, endSql, startSql]
            );
            if (lockedOverlaps.length > 0) {
              return NextResponse.json(
                { error: `Cannot displace locked test "${lockedOverlaps[0].title}". Unlock it first on the Master Calendar.` },
                { status: 409 }
              );
            }

            const overlapBlocks: any[] = await query(
              `SELECT id, planned_start, planned_end 
               FROM schedule_block 
               WHERE facility_id = ? AND active = 1 AND is_locked = 0 AND status IN ('planned', 'delayed')
                 AND planned_start < ? AND planned_end > ?
               ORDER BY planned_start ASC`,
              [facId, endSql, startSql]
            );
            for (const ob of overlapBlocks) {
              const obStart = parseIstDate(ob.planned_start);
              const obEnd = parseIstDate(ob.planned_end);
              const durMs = obEnd.getTime() - obStart.getTime();
              const newStart = new Date(endDt.getTime() + 10 * 60 * 1000);
              const newEnd = new Date(newStart.getTime() + durMs);
              await query(
                `UPDATE schedule_block 
                 SET planned_start = ?, planned_end = ?, base_end = ? 
                 WHERE id = ?`,
                [
                  toIstSqlDatetime(newStart),
                  toIstSqlDatetime(newEnd),
                  toIstSqlDatetime(newEnd),
                  ob.id
                ]
              );
            }
          }
        }

        for (const facId of targetFacilityIds) {
          const titleSuffix = facility_code === 'P' ? ' (Parallel)' : '';
          const ikitSuffix = item.ikit_applicable === 1 && item.ikit_length ? ` (${item.ikit_length})` : '';
          const res: any = await query(
            `INSERT INTO schedule_block (
              lab_id, facility_id, block_kind, request_item_id, title,
              planned_start, planned_end, base_end, status, technician_id, scheduling_mode, created_by, created_at
            ) VALUES (?, ?, 'test', ?, ?, ?, ?, ?, 'planned', ?, ?, ?, NOW())`,
            [
              item.lab_id || 1,
              facId,
              item_id,
              `${item.test_name}${ikitSuffix}${titleSuffix}`,
              startSql,
              endSql,
              endSql,
              assignedTechId,
              scheduling_mode,
              actorUserId
            ]
          );
          createdBlocks.push({ block_id: res.insertId, facility_id: facId, start: startSql, end: endSql });
        }

        await query(
          `UPDATE test_request_item 
           SET status = 'scheduled', assigned_tech_id = ?, updated_by = ?, updated_at = NOW() 
           WHERE id = ?`,
          [assignedTechId, actorUserId, item_id]
        );
      }

      for (const reqId of affectedRequestIds) {
        await query(
          `UPDATE test_request 
           SET state = 'SCHEDULED', updated_at = NOW() 
           WHERE id = ? AND state = 'RECEIVED'`,
          [reqId]
        );
      }

      return NextResponse.json({
        success: true,
        message: `Successfully allotted ${allotItems.length} test(s) to master schedule.`,
        blocks: createdBlocks,
      });
    }

    if (action === "toggle_lock") {
      if (!authPayload || !["SUPER_ADMIN", "INC"].includes(authPayload.roleCode)) {
        return NextResponse.json(
          { error: "Access denied. Only Lab Incharge or Super Admin can lock or unlock tests." },
          { status: 403 }
        );
      }
      if (!block_id) {
        return NextResponse.json({ error: "block_id is required" }, { status: 400 });
      }

      const blockRows: any[] = await query(
        `SELECT id, lab_id, title, is_locked FROM schedule_block WHERE id = ? AND active = 1`,
        [block_id]
      );
      if (!blockRows.length) {
        return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
      }
      const current = blockRows[0];
      const nextLocked = body.is_locked !== undefined ? (body.is_locked ? 1 : 0) : (current.is_locked ? 0 : 1);

      await query(
        `UPDATE schedule_block SET is_locked = ?, updated_by = ?, updated_at = NOW() WHERE id = ?`,
        [nextLocked, actorUserId, block_id]
      );

      await query(
        `INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
         VALUES (?, ?, ?, 'schedule_block', ?, ?, ?, NOW())`,
        [
          current.lab_id || 1,
          actorUserId,
          nextLocked ? "BLOCK_LOCKED" : "BLOCK_UNLOCKED",
          block_id,
          current.title,
          JSON.stringify({ is_locked: nextLocked }),
        ]
      );

      return NextResponse.json({
        success: true,
        is_locked: nextLocked,
        message: nextLocked
          ? `"${current.title}" is now locked and cannot be moved or rescheduled.`
          : `"${current.title}" has been unlocked.`,
      });
    }

    if (action === "replan_block") {
      if (!authPayload || !["SUPER_ADMIN", "INC"].includes(authPayload.roleCode)) {
        return NextResponse.json(
          { error: "Access denied. Only Lab Incharge or Super Admin can re-plan tests." },
          { status: 403 }
        );
      }
      if (!block_id || !planned_start) {
        return NextResponse.json({ error: "block_id and planned_start are required" }, { status: 400 });
      }

      const blockRows: any[] = await query(
        `SELECT id, lab_id, facility_id, title, planned_start, planned_end, status, is_locked
         FROM schedule_block WHERE id = ? AND active = 1`,
        [block_id]
      );
      if (!blockRows.length) {
        return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
      }
      const blk = blockRows[0];

      if (["inprogress", "ended", "completed", "cancelled"].includes(blk.status)) {
        return NextResponse.json(
          { error: `Cannot re-plan a test that is already ${blk.status}.` },
          { status: 400 }
        );
      }
      if (blk.is_locked) {
        return NextResponse.json(
          { error: "This test is locked and cannot be moved or rescheduled. Unlock it first." },
          { status: 400 }
        );
      }

      const oldStartDt = parseIstDate(blk.planned_start);
      const oldEndDt = parseIstDate(blk.planned_end);
      const durMs = Math.max(30 * 60 * 1000, oldEndDt.getTime() - oldStartDt.getTime());

      const newStartDt = parseIstDate(planned_start);
      if (isNaN(newStartDt.getTime())) {
        return NextResponse.json({ error: "Invalid planned_start date" }, { status: 400 });
      }
      const newEndDt = new Date(newStartDt.getTime() + durMs);

      const targetFacId = facility_id ? Number(facility_id) : Number(blk.facility_id);
      const newStartSql = toIstSqlDatetime(newStartDt);
      const newEndSql = toIstSqlDatetime(newEndDt);
      const oldStartSql = toIstSqlDatetime(oldStartDt);
      const oldEndSql = toIstSqlDatetime(oldEndDt);

      // Prevent overlapping a locked block on the target facility
      const lockedCollision: any[] = await query(
        `SELECT id, title FROM schedule_block
         WHERE facility_id = ? AND id != ? AND active = 1 AND is_locked = 1
           AND status NOT IN ('completed', 'cancelled')
           AND planned_start < ? AND planned_end > ?`,
        [targetFacId, block_id, newEndSql, newStartSql]
      );
      if (lockedCollision.length > 0) {
        return NextResponse.json(
          { error: `Slot collides with locked test "${lockedCollision[0].title}".` },
          { status: 409 }
        );
      }

      await query(
        `UPDATE schedule_block
         SET facility_id = ?, planned_start = ?, planned_end = ?, scheduling_mode = 'manual', updated_by = ?, updated_at = NOW()
         WHERE id = ?`,
        [targetFacId, newStartSql, newEndSql, actorUserId, block_id]
      );

      const reasonText = body.reason?.trim() || "Incharge override — manual re-plan";
      await query(
        `INSERT INTO schedule_block_history (block_id, shift_type, old_start, old_end, new_start, new_end, reason, created_by)
         VALUES (?, 'replan', ?, ?, ?, ?, ?, ?)`,
        [block_id, oldStartSql, oldEndSql, newStartSql, newEndSql, reasonText, actorUserId]
      );

      await query(
        `INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
         VALUES (?, ?, 'BLOCK_REPLANNED', 'schedule_block', ?, ?, ?, NOW())`,
        [
          blk.lab_id || 1,
          actorUserId,
          block_id,
          blk.title,
          JSON.stringify({ facility_id: targetFacId, new_start: newStartSql, new_end: newEndSql, reason: reasonText }),
        ]
      );

      return NextResponse.json({
        success: true,
        message: `Re-planned "${blk.title}" successfully.`,
      });
    }

    if (action === "delete_block" || action === "cancel_block") {
      if (!authPayload || !["SUPER_ADMIN", "INC"].includes(authPayload.roleCode)) {
        return NextResponse.json(
          { error: "Access denied. Only Lab Incharge or Super Admin can unschedule tests." },
          { status: 403 }
        );
      }
      if (!block_id) {
        return NextResponse.json({ error: "block_id is required" }, { status: 400 });
      }

      const blockRows: any[] = await query(
        `SELECT request_item_id, status, is_locked, title FROM schedule_block WHERE id = ?`,
        [block_id]
      );
      if (!blockRows.length) {
        return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
      }
      const blk = blockRows[0];
      if (["inprogress", "ended", "completed"].includes(blk.status)) {
        return NextResponse.json(
          { error: `Cannot unschedule a test that is currently ${blk.status}.` },
          { status: 400 }
        );
      }
      if (blk.is_locked) {
        return NextResponse.json(
          { error: "This test is locked and cannot be unscheduled. Unlock it first." },
          { status: 400 }
        );
      }

      const itemId = blk.request_item_id;

      await query(`UPDATE schedule_block SET status = 'cancelled', active = 0, updated_by = ? WHERE id = ?`, [actorUserId, block_id]);

      if (itemId) {
        await query(`UPDATE test_request_item SET status = 'unscheduled' WHERE id = ?`, [itemId]);
        const reqRows: any[] = await query(`SELECT request_id FROM test_request_item WHERE id = ?`, [itemId]);
        if (reqRows?.[0]?.request_id) {
          const reqId = reqRows[0].request_id;
          const schedCount: any[] = await query(
            `SELECT COUNT(*) as c FROM test_request_item WHERE request_id = ? AND status != 'unscheduled' AND active = 1`,
            [reqId]
          );
          if (schedCount?.[0]?.c === 0) {
            await query(`UPDATE test_request SET state = 'RECEIVED' WHERE id = ? AND state = 'SCHEDULED'`, [reqId]);
          }
        }
      }

      return NextResponse.json({ success: true, message: "Schedule block removed and reverted to unscheduled." });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("Calendar action failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
