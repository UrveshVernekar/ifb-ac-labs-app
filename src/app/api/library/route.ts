import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;
    const q = searchParams.get('q');

    let sql = `
      SELECT 
        rle.id,
        rle.lab_id,
        lm.lab_code,
        rle.request_id,
        tr.request_no,
        rle.model_id,
        pm.model_code,
        pm.model_name,
        rle.file_name,
        rle.file_path,
        rle.file_size_bytes,
        rle.summary,
        rle.total_tests,
        rle.ng_tests,
        rle.published_at,
        rle.published_by,
        u.full_name AS publisher_name,
        rle.created_at
      FROM report_library_entry rle
      JOIN lab_master lm ON rle.lab_id = lm.id
      JOIN test_request tr ON rle.request_id = tr.id
      JOIN product_model pm ON rle.model_id = pm.id
      LEFT JOIN user_master u ON rle.published_by = u.id
      WHERE rle.lab_id = ? AND rle.active = 1
    `;
    const params: any[] = [labId];

    if (q && q.trim()) {
      sql += ` AND (
        tr.request_no LIKE ? OR 
        pm.model_code LIKE ? OR 
        pm.model_name LIKE ? OR 
        rle.file_name LIKE ?
      )`;
      const pattern = `%${q.trim()}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    sql += ` ORDER BY rle.published_at DESC`;

    const reports = await query(sql, params);
    return NextResponse.json(reports);
  } catch (error: any) {
    console.error('Error fetching report library:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      lab_id = 1,
      request_id,
      model_id,
      file_name,
      file_size_bytes = 750000,
      summary,
      total_tests = 3,
      ng_tests = 0,
      published_by = 2,
    } = body;

    if (!request_id || !model_id || !file_name) {
      return NextResponse.json({ error: 'request_id, model_id, and file_name are required' }, { status: 400 });
    }

    const res = await query<any>(
      `
      INSERT INTO report_library_entry (
        lab_id, request_id, model_id, file_name, file_path,
        file_size_bytes, summary, total_tests, ng_tests,
        published_at, published_by, created_by
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        NOW(), ?, ?
      )
      `,
      [
        lab_id, request_id, model_id, file_name, `/reports/${file_name}`,
        file_size_bytes, summary || 'Official DQA Validation Report published.',
        total_tests, ng_tests, published_by, published_by
      ]
    );

    // Update request state to CLOSED
    await query(
      `
      UPDATE test_request 
      SET state = 'CLOSED', closed_at = NOW(), updated_by = ?, updated_at = NOW()
      WHERE id = ?
      `,
      [published_by, request_id]
    );

    return NextResponse.json({ success: true, id: res.insertId, message: 'Report published to library' });
  } catch (error: any) {
    console.error('Error publishing report:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
