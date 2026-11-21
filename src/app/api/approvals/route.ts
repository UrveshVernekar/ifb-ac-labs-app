import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;
    const roleCode = searchParams.get('role');

    let sql = `
      SELECT 
        approval_id, lab_id, lab_code, request_id, request_no,
        approval_stage, cycle_number, role_code, approver_id,
        approver_name, requestor_name, model_name, criticality, request_date
      FROM vw_pending_approvals_inbox
      WHERE lab_id = ?
    `;
    const params: any[] = [labId];

    if (roleCode && roleCode !== 'SUPER_ADMIN') {
      sql += ` AND role_code = ?`;
      params.push(roleCode);
    }

    sql += ` ORDER BY request_date ASC`;

    const approvals = await query(sql, params);
    return NextResponse.json(approvals);
  } catch (error: any) {
    console.error('Error fetching approvals:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { approval_id, approver_id = 1, decision, comment = '' } = body;

    if (!approval_id || !decision) {
      return NextResponse.json({ error: 'Missing approval_id or decision' }, { status: 400 });
    }

    await query(`CALL sp_evaluate_request_approval(?, ?, ?, ?);`, [
      approval_id,
      approver_id,
      decision,
      comment,
    ]);

    return NextResponse.json({ success: true, decision });
  } catch (error: any) {
    console.error('Error evaluating approval:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
