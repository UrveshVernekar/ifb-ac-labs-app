import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    // 1. Scheduled Blocks
    const blocks = await query(`
      SELECT 
        sb.id, sb.id as block_id, sb.lab_id, sb.facility_id,
        lf.facility_code, lf.facility_name,
        sb.block_kind, sb.title,
        sb.planned_start, sb.planned_end, sb.base_end,
        sb.actual_start, sb.actual_end,
        sb.status, sb.is_locked,
        u.id as technician_id, u.full_name as technician_name,
        tr.id as request_id, tr.request_no,
        pm.model_code, pm.model_name,
        tm.test_code, tm.execution_type,
        tri.technician_remark, tri.decision as decision_comment,
        COALESCE(SUM(sdl.delay_minutes), 0) as total_delay_minutes,
        MAX(sdl.delay_reason) as delay_reason
      FROM schedule_block sb
      JOIN lab_facility lf ON sb.facility_id = lf.id
      LEFT JOIN user_master u ON sb.technician_id = u.id
      LEFT JOIN test_request_item tri ON sb.request_item_id = tri.id
      LEFT JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN test_request tr ON tri.request_id = tr.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      LEFT JOIN schedule_delay_log sdl ON sb.id = sdl.block_id AND sdl.active = 1
      WHERE sb.lab_id = ? AND sb.active = 1
      GROUP BY 
        sb.id, lf.facility_code, lf.facility_name, u.id, u.full_name,
        tr.id, tr.request_no, pm.model_code, pm.model_name,
        tm.test_code, tm.execution_type, tri.technician_remark, tri.decision
      ORDER BY sb.planned_start ASC
    `, [labId]);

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

    return NextResponse.json({
      blocks,
      facilities,
      settings,
      unscheduled,
      delays
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
