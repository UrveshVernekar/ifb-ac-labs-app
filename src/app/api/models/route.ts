import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const models = await query(`
      SELECT id, model_code, model_name, product_type, brand
      FROM product_model
      WHERE active = 1
      ORDER BY id ASC
    `);
    return NextResponse.json(models);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
