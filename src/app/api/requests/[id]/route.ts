import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = Number(id);

    if (isNaN(requestId)) {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 });
    }

    // 1. Fetch main request info
    const reqRows = await query<any[]>(
      `
      SELECT 
        tr.*,
        lm.lab_code, lm.lab_name,
        pm.model_code, pm.model_name,
        req.full_name AS requestor_name, req.department AS requestor_dept, req.email AS requestor_email,
        rec.full_name AS received_by_name
      FROM test_request tr
      JOIN lab_master lm ON tr.lab_id = lm.id
      JOIN user_master req ON tr.requestor_id = req.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      LEFT JOIN user_master rec ON tr.received_by = rec.id
      WHERE tr.id = ? AND tr.active = 1
      `,
      [requestId]
    );

    if (!reqRows.length) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    const testReq = reqRows[0];

    // 2. Fetch serials
    const serials = await query<any[]>(
      `SELECT id, unit_type, serial_no FROM test_request_serial WHERE request_id = ? AND active = 1 ORDER BY id ASC`,
      [requestId]
    );

    // 3. Fetch test items with schedule & tech details
    const items = await query<any[]>(
      `
      SELECT 
        tri.*,
        tm.test_code, tm.test_name, tc.category_name AS test_category,
        tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tech.full_name AS assigned_tech_name,
        dec_user.full_name AS decided_by_name,
        sb.facility_id, lf.facility_code, lf.facility_name,
        sb.planned_start, sb.planned_end, sb.actual_start, sb.actual_end,
        sb.status AS block_status
      FROM test_request_item tri
      JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN test_category tc ON tm.category_id = tc.id
      LEFT JOIN user_master tech ON tri.assigned_tech_id = tech.id
      LEFT JOIN user_master dec_user ON tri.decided_by = dec_user.id
      LEFT JOIN schedule_block sb ON tri.id = sb.request_item_id AND sb.active = 1
      LEFT JOIN lab_facility lf ON sb.facility_id = lf.id
      WHERE tri.request_id = ? AND tri.active = 1
      ORDER BY tri.id ASC
      `,
      [requestId]
    );

    // 4. Fetch approval history
    const approvals = await query<any[]>(
      `
      SELECT 
        rah.id, rah.approval_stage, rah.cycle_number, rah.role_code,
        rah.decision, rah.comment, rah.action_timestamp,
        u.full_name AS approver_name
      FROM request_approval_history rah
      LEFT JOIN user_master u ON rah.approver_id = u.id
      WHERE rah.request_id = ? AND rah.active = 1
      ORDER BY rah.cycle_number ASC, rah.id ASC
      `,
      [requestId]
    );

    // 5. Fetch NCRs
    const ncrs = await query<any[]>(
      `
      SELECT 
        ncr.id, ncr.ncr_no, ncr.severity, ncr.problem_description,
        ncr.status, ncr.created_at, ncr.target_closure_date,
        u.full_name AS responsible_person
      FROM ncr_record ncr
      LEFT JOIN user_master u ON ncr.responsible_user_id = u.id
      WHERE ncr.request_id = ? AND ncr.active = 1
      ORDER BY ncr.id DESC
      `,
      [requestId]
    );

    // 6. Fetch published report if any
    const reportRows = await query<any[]>(
      `
      SELECT 
        rle.*,
        u.full_name AS publisher_name
      FROM report_library_entry rle
      LEFT JOIN user_master u ON rle.published_by = u.id
      WHERE rle.request_id = ? AND rle.active = 1
      LIMIT 1
      `,
      [requestId]
    );

    // 7. Timeline events
    const timeline = [
      {
        id: 1,
        action: `Request created (${testReq.request_no})`,
        comment: testReq.purpose || 'Initial test requisition submitted',
        user_name: testReq.requestor_name,
        created_at: testReq.request_date,
        kind: 'info',
      },
      ...approvals
        .filter((a) => a.decision !== 'pending')
        .map((a) => ({
          id: a.id + 100,
          action: `${a.approval_stage === 'report' ? 'Report ' : ''}Approval: ${a.decision.toUpperCase()} by ${a.role_code}`,
          comment: a.comment,
          user_name: a.approver_name,
          created_at: a.action_timestamp || testReq.request_date,
          kind: a.decision === 'approved' ? 'ok' : 'bad',
        })),
    ];

    if (testReq.received_at) {
      timeline.push({
        id: 300,
        action: 'Sample received at Lab store',
        comment: testReq.receive_remarks || 'Physical units verified against request serials',
        user_name: testReq.received_by_name || 'Lab Incharge',
        created_at: testReq.received_at,
        kind: 'ok',
      });
    }

    if (testReq.closed_at) {
      timeline.push({
        id: 400,
        action: testReq.force_closed ? 'Force-closed by Lab Incharge' : 'Request closed & report published',
        comment: testReq.force_close_reason || 'All test objectives completed',
        user_name: 'DQA Lab Incharge',
        created_at: testReq.closed_at,
        kind: 'ok',
      });
    }

    timeline.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return NextResponse.json({
      ...testReq,
      serials,
      items,
      approvals,
      ncrs,
      timeline,
      report: reportRows[0] || null,
    });
  } catch (error: any) {
    console.error('Error fetching request detail:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestId = Number(id);
    const body = await request.json();
    const { action, userId = 2, comment, itemId, decision, reason } = body;

    if (action === 'receive') {
      await query(
        `
        UPDATE test_request 
        SET state = 'RECEIVED', received_at = NOW(), received_by = ?, receive_remarks = ?, updated_by = ?, updated_at = NOW()
        WHERE id = ?
        `,
        [userId, comment || 'Received sample by Incharge', userId, requestId]
      );
      return NextResponse.json({ success: true, message: 'Request received successfully' });
    }

    if (action === 'decide') {
      if (!itemId || !['OK', 'NG'].includes(decision)) {
        return NextResponse.json({ error: 'Valid itemId and decision (OK/NG) required' }, { status: 400 });
      }
      await query(
        `
        UPDATE test_request_item 
        SET decision = ?, decision_comment = ?, decided_by = ?, decided_at = NOW(), updated_by = ?, updated_at = NOW()
        WHERE id = ? AND request_id = ?
        `,
        [decision, comment || null, userId, userId, itemId, requestId]
      );
      return NextResponse.json({ success: true, message: `Test decision recorded as ${decision}` });
    }

    if (action === 'force_close') {
      await query(
        `
        UPDATE test_request 
        SET state = 'CLOSED', closed_at = NOW(), force_closed = 1, force_close_reason = ?, updated_by = ?, updated_at = NOW()
        WHERE id = ?
        `,
        [reason || comment || 'Force closed by Incharge override', userId, requestId]
      );
      return NextResponse.json({ success: true, message: 'Request force closed successfully' });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating request:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
