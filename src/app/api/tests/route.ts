import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    const tests = await query(`
      SELECT 
        tm.id, tm.lab_id, tm.category_id, tc.category_name,
        tm.test_code, tm.test_name, tm.run_minutes, tm.duration_15m_minutes,
        tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        (tm.run_minutes + tm.install_minutes + tm.condition_minutes + tm.buffer_minutes) as total_duration_minutes,
        tm.test_condition, tm.idu_db_temp, tm.idu_wb_temp, tm.odu_db_temp, tm.odu_wb_temp,
        tm.test_mode, tm.execution_type, tm.ikit_applicable, tm.standard_ref, tm.note,
        GROUP_CONCAT(DISTINCT lf.facility_code ORDER BY lf.id ASC) as compatible_facilities
      FROM test_master tm
      JOIN test_category tc ON tm.category_id = tc.id
      LEFT JOIN facility_capability fc ON tm.id = fc.test_id
      LEFT JOIN lab_facility lf ON fc.facility_id = lf.id
      WHERE tm.lab_id = ? AND tm.active = 1
      GROUP BY tm.id, tm.lab_id, tm.category_id, tc.category_name,
        tm.test_code, tm.test_name, tm.run_minutes, tm.duration_15m_minutes,
        tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tm.test_condition, tm.idu_db_temp, tm.idu_wb_temp, tm.odu_db_temp, tm.odu_wb_temp,
        tm.test_mode, tm.execution_type, tm.ikit_applicable, tm.standard_ref, tm.note, tc.display_order
      ORDER BY tc.display_order ASC, tm.test_code ASC
    `, [labId]);

    return NextResponse.json(tests);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
