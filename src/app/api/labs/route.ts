import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const labs = await query(`
      SELECT 
        id, lab_code, lab_name, division, location, incharge_user_id, description, active
      FROM lab_master 
      WHERE active = 1 
      ORDER BY id ASC
    `);
    return NextResponse.json(labs);
  } catch (error: any) {
    console.error('Error fetching labs:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
