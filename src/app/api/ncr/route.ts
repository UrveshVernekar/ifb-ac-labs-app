import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    const ncrs = await query(`
      SELECT 
        ncr_id, lab_id, lab_code, ncr_no, request_no, model_name,
        severity, ncr_source, title, status, responsible_person,
        target_closure_date, created_at, closed_at
      FROM vw_ncr_management_summary
      WHERE lab_id = ?
      ORDER BY created_at DESC
    `, [labId]);

    return NextResponse.json(ncrs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
