import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    const facilities = await query(`
      SELECT id, lab_id, facility_code, facility_name, facility_type, location_line, is_operational
      FROM lab_facility
      WHERE lab_id = ? AND active = 1
      ORDER BY id ASC
    `, [labId]);

    return NextResponse.json(facilities);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
