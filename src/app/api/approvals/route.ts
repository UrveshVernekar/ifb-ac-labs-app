import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;
    const roleCode = searchParams.get('role');

    let sql = `
      SELECT 
        v.approval_id, v.lab_id, v.lab_code, v.request_id, v.request_no,
        v.approval_stage, v.cycle_number, v.role_code, v.approver_id,
        v.approver_name, v.requestor_name, v.model_name, v.criticality, v.request_date
      FROM vw_pending_approvals_inbox v
      JOIN test_request tr ON v.request_id = tr.id
      WHERE v.lab_id = ?
        AND tr.state IN ('PENDING', 'REAPPROVAL', 'REPORT_PENDING')
        AND tr.active = 1
    `;
    const params: any[] = [labId];

    if (roleCode && roleCode !== 'SUPER_ADMIN') {
      sql += ` AND v.role_code = ?`;
      params.push(roleCode);
    }

    sql += ` ORDER BY v.request_date ASC`;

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

    // Ensure the parent request is still in an approvable state
    const checkRows: any[] = await query(
      `SELECT rah.request_id, rah.approval_stage, rah.role_code, rah.approver_id, tr.state
       FROM request_approval_history rah
       JOIN test_request tr ON rah.request_id = tr.id
       WHERE rah.id = ? AND rah.active = 1
       LIMIT 1`,
      [approval_id]
    );

    if (!checkRows.length) {
      return NextResponse.json({ error: 'Approval record not found or already closed' }, { status: 404 });
    }

    const { request_id, approval_stage, role_code, approver_id: assignedApproverId, state } = checkRows[0];
    if (!['PENDING', 'REAPPROVAL', 'REPORT_PENDING'].includes(state)) {
      return NextResponse.json(
        { error: `Cannot evaluate approval: requisition is already in ${state} state.` },
        { status: 400 }
      );
    }

    // For R&D approval, only the specifically assigned R&D approver is eligible
    if (role_code === 'RD' && Number(approver_id) !== Number(assignedApproverId)) {
      return NextResponse.json(
        { error: 'Access denied. Only the assigned R&D approver can evaluate this request.' },
        { status: 403 }
      );
    }

    await query(`CALL sp_evaluate_request_approval(?, ?, ?, ?);`, [
      approval_id,
      approver_id,
      decision,
      comment,
    ]);

    // If rejected or returned, close any other pending approval rows in the same stage
    if (decision === 'rejected' || decision === 'returned') {
      await query(
        `UPDATE request_approval_history
         SET active = 0, updated_by = ?, updated_at = NOW()
         WHERE request_id = ? AND approval_stage = ? AND decision = 'pending' AND id != ?`,
        [approver_id, request_id, approval_stage, approval_id]
      );
    }

    return NextResponse.json({ success: true, decision });
  } catch (error: any) {
    console.error('Error evaluating approval:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
