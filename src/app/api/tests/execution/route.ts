import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get("labId")) || 1;
    const technicianId = searchParams.get("technicianId");
    const role = searchParams.get("role");

    let sql = `
      SELECT 
        sb.id,
        sb.id AS block_id,
        sb.lab_id,
        sb.facility_id,
        lf.facility_code,
        lf.facility_name,
        lf.location_line,
        sb.block_kind,
        sb.title,
        sb.planned_start,
        sb.planned_end,
        sb.base_end,
        sb.actual_start,
        sb.actual_end,
        sb.status,
        sb.is_locked,
        sb.technician_id,
        u.full_name AS technician_name,
        tr.id AS request_id,
        tr.request_no,
        tr.state AS request_state,
        pm.model_code,
        pm.model_name,
        tm.id AS test_id,
        tm.test_code,
        tm.test_name,
        tm.run_minutes,
        tm.duration_15m_minutes,
        tm.install_minutes,
        tm.condition_minutes,
        tm.buffer_minutes,
        (COALESCE(tm.run_minutes, 0) + COALESCE(tm.install_minutes, 0) + COALESCE(tm.condition_minutes, 0) + COALESCE(tm.buffer_minutes, 0)) AS total_duration_minutes,
        tri.id AS request_item_id,
        tri.status AS item_status,
        tri.technician_remark,
        tri.measured_summary,
        tri.technician_notes,
        tri.decision,
        tri.decision_comment,
        COALESCE(SUM(sdl.delay_minutes), 0) AS total_delay_minutes,
        MAX(sdl.delay_reason) AS latest_delay_reason
      FROM schedule_block sb
      JOIN lab_facility lf ON sb.facility_id = lf.id
      LEFT JOIN user_master u ON sb.technician_id = u.id
      LEFT JOIN test_request_item tri ON sb.request_item_id = tri.id
      LEFT JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN test_request tr ON tri.request_id = tr.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      LEFT JOIN schedule_delay_log sdl ON sb.id = sdl.block_id AND sdl.active = 1
      WHERE sb.lab_id = ? AND sb.active = 1
    `;
    const params: any[] = [labId];

    if (role === "TECH" && technicianId && Number(technicianId) > 0) {
      sql += ` AND (sb.technician_id = ? OR sb.technician_id IS NULL)`;
      params.push(Number(technicianId));
    } else if (technicianId && Number(technicianId) > 0) {
      sql += ` AND sb.technician_id = ?`;
      params.push(Number(technicianId));
    }

    sql += `
      GROUP BY 
        sb.id, lf.facility_code, lf.facility_name, lf.location_line,
        u.full_name, tr.id, tr.request_no, tr.state,
        pm.model_code, pm.model_name, tm.id, tm.test_code, tm.test_name,
        tm.run_minutes, tm.duration_15m_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tri.id, tri.status, tri.technician_remark, tri.measured_summary, tri.technician_notes,
        tri.decision, tri.decision_comment
      ORDER BY sb.planned_start ASC
    `;

    const blocks: any[] = await query(sql, params);

    // Fetch delays for all active blocks
    const blockIds = blocks.map((b) => b.id);
    let delaysMap: Record<number, any[]> = {};
    if (blockIds.length > 0) {
      const placeholders = blockIds.map(() => "?").join(",");
      const delays: any[] = await query(
        `
        SELECT 
          sdl.id, sdl.block_id, sdl.delay_reason, sdl.delay_minutes, sdl.notes, sdl.logged_at,
          u.full_name AS logged_by_name
        FROM schedule_delay_log sdl
        LEFT JOIN user_master u ON sdl.logged_by = u.id
        WHERE sdl.block_id IN (${placeholders}) AND sdl.active = 1
        ORDER BY sdl.logged_at ASC
        `,
        blockIds
      );
      delays.forEach((d) => {
        if (!delaysMap[d.block_id]) delaysMap[d.block_id] = [];
        delaysMap[d.block_id].push(d);
      });
    }

    const enrichedBlocks = blocks.map((b) => ({
      ...b,
      delays: delaysMap[b.id] || [],
    }));

    return NextResponse.json({
      success: true,
      blocks: enrichedBlocks,
    });
  } catch (error: any) {
    console.error("Failed to load test executions:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, block_id, user_id, delay_reason, delay_minutes, notes, remark, measured_summary } = body;

    if (!block_id) {
      return NextResponse.json({ error: "block_id is required" }, { status: 400 });
    }

    const targetBlocks = await query<any[]>(
      `SELECT sb.*, tri.request_id FROM schedule_block sb LEFT JOIN test_request_item tri ON sb.request_item_id = tri.id WHERE sb.id = ? AND sb.active = 1 LIMIT 1`,
      [block_id]
    );

    if (!targetBlocks || targetBlocks.length === 0) {
      return NextResponse.json({ error: "Schedule block not found" }, { status: 404 });
    }

    const block = targetBlocks[0];
    const effectiveUserId = user_id || 1;

    switch (action) {
      case "start": {
        // Prevent starting if already running or completed
        if (block.status === "completed") {
          return NextResponse.json({ error: "Test is already completed" }, { status: 400 });
        }

        // Check if another test is actively running on the same station/facility
        const runningConflict = await query<any[]>(
          `SELECT id, title FROM schedule_block WHERE facility_id = ? AND status = 'inprogress' AND id != ? AND active = 1 LIMIT 1`,
          [block.facility_id, block_id]
        );

        if (runningConflict && runningConflict.length > 0) {
          return NextResponse.json(
            { error: `"${runningConflict[0].title}" is still running on this chamber line. Please END it first.` },
            { status: 409 }
          );
        }

        await query(
          `UPDATE schedule_block SET status = 'inprogress', actual_start = COALESCE(actual_start, NOW()), updated_by = ? WHERE id = ?`,
          [effectiveUserId, block_id]
        );

        if (block.request_item_id) {
          await query(
            `UPDATE test_request_item SET status = 'inprogress', updated_by = ? WHERE id = ?`,
            [effectiveUserId, block.request_item_id]
          );
        }

        if (block.request_id) {
          await query(
            `UPDATE test_request SET state = 'IN_TESTING', updated_by = ? WHERE id = ? AND state IN ('RECEIVED', 'SCHEDULED', 'APPROVED')`,
            [effectiveUserId, block.request_id]
          );
        }

        return NextResponse.json({ success: true, message: "Test started successfully", status: "inprogress" });
      }

      case "end": {
        await query(
          `UPDATE schedule_block SET status = 'ended', actual_end = NOW(), updated_by = ? WHERE id = ?`,
          [effectiveUserId, block_id]
        );

        if (block.request_item_id) {
          await query(
            `UPDATE test_request_item SET status = 'ended', updated_by = ? WHERE id = ?`,
            [effectiveUserId, block.request_item_id]
          );
        }

        // If a delay reason & minutes were submitted at end time
        if (delay_minutes && Number(delay_minutes) > 0 && delay_reason) {
          await query(`CALL sp_log_test_delay(?, ?, ?, ?, ?);`, [
            block_id,
            delay_reason,
            Number(delay_minutes),
            notes || "Delay logged at test end",
            effectiveUserId,
          ]);
        }

        return NextResponse.json({ success: true, message: "Test marked as ended. Ready for completion.", status: "ended" });
      }

      case "delay": {
        if (!delay_reason || !delay_minutes || Number(delay_minutes) <= 0) {
          return NextResponse.json({ error: "Delay reason and positive duration (minutes) are required." }, { status: 400 });
        }

        await query(`CALL sp_log_test_delay(?, ?, ?, ?, ?);`, [
          block_id,
          delay_reason,
          Number(delay_minutes),
          notes || "",
          effectiveUserId,
        ]);

        return NextResponse.json({ success: true, message: `Delay of ${delay_minutes} min logged and schedule shifted.` });
      }

      case "complete": {
        if (!remark || !["OK", "NG"].includes(remark)) {
          return NextResponse.json({ error: "Technician remark ('OK' or 'NG') is required." }, { status: 400 });
        }

        await query(`CALL sp_complete_test_execution(?, ?, ?, ?, ?);`, [
          block_id,
          effectiveUserId,
          remark,
          measured_summary || "",
          notes || "",
        ]);

        return NextResponse.json({ success: true, message: "Test marked as completed." });
      }

      case "not_run": {
        await query(
          `UPDATE schedule_block SET status = 'cancelled', updated_by = ? WHERE id = ?`,
          [effectiveUserId, block_id]
        );

        if (block.request_item_id) {
          await query(
            `UPDATE test_request_item SET status = 'done', technician_remark = 'NG', technician_notes = ?, updated_by = ? WHERE id = ?`,
            [`Not run: ${notes || "Cancelled by technician"}`, effectiveUserId, block.request_item_id]
          );
        }

        return NextResponse.json({ success: true, message: "Test marked as not run." });
      }

      case "delete":
      case "cancel": {
        await query(`UPDATE schedule_block SET status = 'cancelled', active = 0, updated_by = ? WHERE id = ?`, [effectiveUserId, block_id]);
        if (block.request_item_id) {
          await query(`UPDATE test_request_item SET status = 'unscheduled', updated_by = ? WHERE id = ?`, [effectiveUserId, block.request_item_id]);
        }
        return NextResponse.json({ success: true, message: "Schedule block cancelled and reverted to unscheduled." });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (error: any) {
    console.error("Test execution action failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
