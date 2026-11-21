import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    const blocks = await query(`
      SELECT 
        block_id, lab_id, lab_code, facility_id, facility_code,
        block_kind, title, planned_start, planned_end, actual_start, actual_end,
        status, is_locked, technician_name, request_no
      FROM vw_calendar_gantt_feed
      WHERE lab_id = ?
      ORDER BY planned_start ASC
    `, [labId]);

    return NextResponse.json(blocks);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
