import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveOrCreateProductModel } from '@/lib/models';
import { AUTH_COOKIE_NAME, verifyJwtToken } from '@/lib/auth';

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
        req.full_name AS requestor_name, req.department AS requestor_dept, req.email AS requestor_email, req.phone AS requestor_phone,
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

    // 2b. Fetch part details (if part submission)
    const partRows = await query<any[]>(
      `SELECT id, part_no, part_name, sample_qty, is_reserved, supplier_name, supplier_location FROM test_request_part WHERE request_id = ? AND active = 1 LIMIT 1`,
      [requestId]
    );

    // 2c. Fetch attachments
    const attachments = await query<any[]>(
      `SELECT id, request_id, file_name, original_name, mime_type, file_size, created_at
       FROM test_request_attachment
       WHERE request_id = ? AND active = 1
       ORDER BY id ASC`,
      [requestId]
    );

    // 3. Fetch test items with schedule & tech details
    const rawItems = await query<any[]>(
      `
      SELECT 
        tri.*,
        tm.test_code, tm.test_name, tc.category_name AS test_category,
        tm.run_minutes, tm.install_minutes, tm.condition_minutes, tm.buffer_minutes,
        tech.full_name AS assigned_tech_name,
        dec_user.full_name AS decided_by_name
      FROM test_request_item tri
      JOIN test_master tm ON tri.test_id = tm.id
      LEFT JOIN test_category tc ON tm.category_id = tc.id
      LEFT JOIN user_master tech ON tri.assigned_tech_id = tech.id
      LEFT JOIN user_master dec_user ON tri.decided_by = dec_user.id
      WHERE tri.request_id = ? AND tri.active = 1
      ORDER BY tri.id ASC
      `,
      [requestId]
    );

    // Fetch schedule blocks for these items
    const scheduleBlocks =
      rawItems.length > 0
        ? await query<any[]>(
            `
            SELECT 
              sb.id AS block_id, sb.request_item_id, sb.facility_id,
              lf.facility_code, lf.facility_name,
              sb.planned_start, sb.planned_end, sb.actual_start, sb.actual_end,
              sb.status AS block_status
            FROM schedule_block sb
            LEFT JOIN lab_facility lf ON sb.facility_id = lf.id
            WHERE sb.request_item_id IN (${rawItems.map((i) => Number(i.id)).join(",")})
              AND sb.active = 1
            ORDER BY sb.id ASC
            `
          )
        : [];

    const blocksByItem = new Map<number, any[]>();
    for (const sb of scheduleBlocks) {
      const list = blocksByItem.get(sb.request_item_id) || [];
      list.push(sb);
      blocksByItem.set(sb.request_item_id, list);
    }

    const items = rawItems.map((item) => {
      const blocks = blocksByItem.get(item.id) || [];
      if (blocks.length === 0) {
        return {
          ...item,
          facility_id: null,
          facility_code: null,
          facility_name: null,
          planned_start: null,
          planned_end: null,
          actual_start: null,
          actual_end: null,
          block_status: null,
          blocks: [],
        };
      }

      const facilityCodes = Array.from(new Set(blocks.map((b) => b.facility_code).filter(Boolean)));
      const facilityNames = Array.from(new Set(blocks.map((b) => b.facility_name).filter(Boolean)));

      const isParallel = facilityNames.length > 1;
      const combinedFacilityName = isParallel
        ? `${facilityNames.join(" + ")} (Parallel)`
        : facilityNames[0] || null;
      const combinedFacilityCode = isParallel
        ? `${facilityCodes.join(" + ")} (Parallel)`
        : facilityCodes[0] || null;

      const plannedStart = blocks.reduce(
        (min, b) => (!min || new Date(b.planned_start) < new Date(min) ? b.planned_start : min),
        null as string | null
      );
      const plannedEnd = blocks.reduce(
        (max, b) => (!max || new Date(b.planned_end) > new Date(max) ? b.planned_end : max),
        null as string | null
      );
      const actualStart = blocks.reduce(
        (min, b) =>
          b.actual_start && (!min || new Date(b.actual_start) < new Date(min)) ? b.actual_start : min,
        null as string | null
      );
      const actualEnd = blocks.reduce(
        (max, b) =>
          b.actual_end && (!max || new Date(b.actual_end) > new Date(max)) ? b.actual_end : max,
        null as string | null
      );

      return {
        ...item,
        facility_id: blocks[0].facility_id,
        facility_code: combinedFacilityCode,
        facility_name: combinedFacilityName,
        planned_start: plannedStart,
        planned_end: plannedEnd,
        actual_start: actualStart,
        actual_end: actualEnd,
        block_status: blocks[0].block_status,
        blocks,
      };
    });

    // 4. Fetch approval history
    const approvals = await query<any[]>(
      `
      SELECT 
        rah.id, rah.approval_stage, rah.cycle_number, rah.role_code, rah.approver_id,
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
      part: partRows[0] || null,
      attachments,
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

    if (action === 'submit_draft' || action === 'update_draft') {
      const reqRows: any[] = await query(`SELECT id, request_no, lab_id, requestor_id, state, submission_type, rd_approver_id FROM test_request WHERE id = ?`, [requestId]);
      if (!reqRows.length) {
        return NextResponse.json({ error: 'Request not found' }, { status: 404 });
      }
      const req = reqRows[0];
      if (!['DRAFT', 'RETURNED'].includes(req.state)) {
        return NextResponse.json({ error: 'Only draft or returned requisitions can be edited or submitted' }, { status: 400 });
      }

      const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
      const authPayload = token ? await verifyJwtToken(token) : null;
      const actingUserId = authPayload?.userId ?? userId;
      const actingUsers: any[] = actingUserId
        ? await query(
            `SELECT u.id, rm.role_code FROM user_master u LEFT JOIN role_master rm ON u.role_id = rm.id WHERE u.id = ? AND u.active = 1 LIMIT 1`,
            [actingUserId]
          )
        : [];
      const actingRole = actingUsers[0]?.role_code;
      if (actingRole !== 'SUPER_ADMIN' && Number(req.requestor_id) !== Number(actingUserId)) {
        return NextResponse.json(
          { error: 'Only the original requestor or Super Admin can edit or resubmit this requisition' },
          { status: 403 }
        );
      }

      const {
        model_id,
        model_no,
        model_name,
        rd_approver_id,
        sample_count,
        product_make,
        criticality,
        need_by_date,
        submission_type,
        event_type,
        event_other,
        purpose,
        additional_details,
        change_desc,
        special_instruction,
        standard_ref,
        reservation_no,
        reservation_date,
        sample_posting,
        full_loaded,
        full_loaded_remarks,
        serials,
        part,
        tests: testItems,
      } = body;

      const effectiveSubmissionType = submission_type || req.submission_type;
      const resolvedModelId =
        effectiveSubmissionType === 'product'
          ? await resolveOrCreateProductModel({
              modelId: model_id,
              modelNo: model_no,
              modelName: model_name,
              brand: product_make,
              userId: Number(userId) || 1,
            })
          : null;

      // 1. Update fields if provided
      await query(
        `UPDATE test_request 
         SET model_id = ?,
             rd_approver_id = COALESCE(?, rd_approver_id),
             sample_count = COALESCE(?, sample_count),
             product_make = COALESCE(?, product_make),
             criticality = COALESCE(?, criticality),
             need_by_date = COALESCE(?, need_by_date),
             submission_type = COALESCE(?, submission_type),
             event_type = COALESCE(?, event_type),
             event_other = ?,
             purpose = COALESCE(?, purpose),
             additional_details = ?,
             change_desc = ?,
             special_instruction = ?,
             standard_ref = COALESCE(?, standard_ref),
             reservation_no = ?,
             reservation_date = ?,
             sample_posting = ?,
             full_loaded = COALESCE(?, full_loaded),
             full_loaded_remarks = ?,
             updated_by = ?, updated_at = NOW()
         WHERE id = ?`,
        [
          resolvedModelId,
          rd_approver_id ? Number(rd_approver_id) : null,
          sample_count ? Math.max(1, Number(sample_count)) : null,
          product_make?.trim() || null,
          criticality || null,
          need_by_date || null,
          submission_type || null,
          event_type || null,
          event_other?.trim() || null,
          purpose || null,
          additional_details?.trim() || null,
          change_desc?.trim() || null,
          special_instruction?.trim() || null,
          standard_ref?.trim() || null,
          reservation_no?.trim() || null,
          reservation_date || null,
          sample_posting?.trim() || null,
          full_loaded || null,
          full_loaded_remarks?.trim() || null,
          userId,
          requestId,
        ]
      );

      // 2. If serials provided, replace serials
      if (Array.isArray(serials)) {
        await query(`DELETE FROM test_request_serial WHERE request_id = ?`, [requestId]);
        for (const s of serials) {
          if (s.serial_no?.trim()) {
            await query(
              `INSERT INTO test_request_serial (request_id, unit_type, serial_no, created_by) VALUES (?, ?, ?, ?)`,
              [requestId, s.unit_type || 'IDU', s.serial_no.trim(), userId]
            );
          }
        }
      }

      // 2b. Replace or clear part details
      await query(`DELETE FROM test_request_part WHERE request_id = ?`, [requestId]);
      if ((submission_type || req.submission_type) === 'part' && part && (part.part_no?.trim() || part.part_name?.trim())) {
        await query(
          `INSERT INTO test_request_part (
            request_id, part_no, part_name, sample_qty, is_reserved, supplier_name, supplier_location, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            requestId,
            part.part_no?.trim() || '',
            part.part_name?.trim() || '',
            Math.max(0, Number(part.sample_qty) || 1),
            part.is_reserved === 'Yes' ? 'Yes' : 'No',
            part.supplier_name?.trim() || null,
            part.supplier_location?.trim() || null,
            userId,
          ]
        );
      }

      // 3. If tests provided, replace items
      if (Array.isArray(testItems)) {
        await query(`DELETE FROM test_request_item WHERE request_id = ?`, [requestId]);
        for (const t of testItems) {
          if (t.test_id) {
            await query(
              `INSERT INTO test_request_item (request_id, test_id, ikit_length, status, active, created_by, created_at) VALUES (?, ?, ?, 'unscheduled', 1, ?, NOW())`,
              [requestId, t.test_id, t.ikit_length || '3.0m', userId]
            );
          }
        }
      }

      // 4. If action is submit_draft, transition to PENDING and initialize stage-gate approvals
      if (action === 'submit_draft') {
        const checkItems: any[] = await query(`SELECT id FROM test_request_item WHERE request_id = ? AND active = 1`, [requestId]);
        if (!checkItems.length) {
          return NextResponse.json({ error: 'Cannot submit a requisition without tests selected' }, { status: 400 });
        }

        await query(
          `UPDATE test_request SET state = 'PENDING', updated_by = ?, updated_at = NOW() WHERE id = ?`,
          [userId, requestId]
        );

        // Deactivate any previous request-stage approvals (e.g. from a RETURNED cycle) and create fresh cycle
        await query(
          `UPDATE request_approval_history SET active = 0 WHERE request_id = ? AND approval_stage = 'request' AND active = 1`,
          [requestId]
        );
        const cycleRows: any[] = await query(
          `SELECT COALESCE(MAX(cycle_number), 0) + 1 AS next_cycle FROM request_approval_history WHERE request_id = ? AND approval_stage = 'request'`,
          [requestId]
        );
        const nextCycle = cycleRows[0]?.next_cycle || 1;

        const hodUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 2 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [req.lab_id]);
        const rdUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 4 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [req.lab_id]);
        const logUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 7 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [req.lab_id]);

        const effectiveRdApproverId = rd_approver_id
          ? Number(rd_approver_id)
          : req.rd_approver_id || rdUser[0]?.user_id || 5;

        const approverRoles = [
          { role: 'HOD', id: hodUser[0]?.user_id || 2 },
          { role: 'RD', id: effectiveRdApproverId },
          { role: 'LOG', id: logUser[0]?.user_id || 6 },
        ];

        for (const ar of approverRoles) {
          await query(
            `INSERT INTO request_approval_history (request_id, approval_stage, cycle_number, role_code, approver_id, decision, created_by, created_at)
             VALUES (?, 'request', ?, ?, ?, 'pending', ?, NOW())`,
            [requestId, nextCycle, ar.role, ar.id, userId || req.requestor_id]
          );
        }

        await query(
          `INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
           VALUES (?, ?, 'SUBMIT_DRAFT', 'test_request', ?, ?, ?, NOW())`,
          [
            req.lab_id,
            userId,
            requestId,
            req.request_no,
            JSON.stringify({ message: 'Draft submitted as official requisition' }),
          ]
        );

        return NextResponse.json({
          success: true,
          message: 'Requisition submitted successfully. Sent for HOD / RD / Logistics approval.',
          state: 'PENDING',
        });
      }

      return NextResponse.json({
        success: true,
        message: 'Draft requisition updated successfully',
      });
    }

    if (action === 'edit_request') {
      const { need_by_date, criticality, purpose } = body;
      await query(
        `UPDATE test_request 
         SET need_by_date = COALESCE(?, need_by_date), 
             criticality = COALESCE(?, criticality), 
             purpose = COALESCE(?, purpose),
             updated_by = ?, updated_at = NOW()
         WHERE id = ?`,
        [need_by_date || null, criticality || null, purpose || null, userId, requestId]
      );
      return NextResponse.json({ success: true, message: 'Request parameters updated' });
    }

    if (action === 'add_tests') {
      const { tids, pic = 'HOD', comment: addComment = '' } = body;
      if (!tids || !Array.isArray(tids) || tids.length === 0) {
        return NextResponse.json({ error: 'Pick at least one test to add' }, { status: 400 });
      }

      const reqRows: any[] = await query(`SELECT id, request_no, lab_id, state FROM test_request WHERE id = ?`, [requestId]);
      if (!reqRows.length) {
        return NextResponse.json({ error: 'Request not found' }, { status: 404 });
      }
      const req = reqRows[0];

      const existingItems: any[] = await query(`SELECT test_id FROM test_request_item WHERE request_id = ? AND active = 1`, [requestId]);
      const existingTestIds = new Set(existingItems.map((x: any) => Number(x.test_id)));
      const toAdd = tids.map(Number).filter(tid => !existingTestIds.has(tid));

      if (toAdd.length === 0) {
        return NextResponse.json({ error: 'Selected tests are already on this request' }, { status: 400 });
      }

      for (const tid of toAdd) {
        await query(
          `INSERT INTO test_request_item (request_id, test_id, ikit_length, status, active, created_by, created_at)
           VALUES (?, ?, '3.0m', 'unscheduled', 1, ?, NOW())`,
          [requestId, tid, userId]
        );
      }

      await query(
        `UPDATE test_request SET state = 'REAPPROVAL', updated_by = ?, updated_at = NOW() WHERE id = ?`,
        [userId, requestId]
      );

      const cycleRows: any[] = await query(
        `SELECT COALESCE(MAX(cycle_number), 0) + 1 AS next_cycle FROM request_approval_history WHERE request_id = ?`,
        [requestId]
      );
      const nextCycle = cycleRows?.[0]?.next_cycle || 2;

      // HOD approver id: 2 (Rajesh Kamat)
      await query(
        `INSERT INTO request_approval_history (request_id, approval_stage, cycle_number, role_code, approver_id, decision, comment, active, created_by, created_at)
         VALUES (?, 'reapproval', ?, 'HOD', 2, 'pending', '', 1, ?, NOW())`,
        [requestId, nextCycle, userId]
      );

      if (pic === 'HOD+RD') {
        // RD approver id: 4 (Sneha Fernandes)
        await query(
          `INSERT INTO request_approval_history (request_id, approval_stage, cycle_number, role_code, approver_id, decision, comment, active, created_by, created_at)
           VALUES (?, 'reapproval', ?, 'RD', 4, 'pending', '', 1, ?, NOW())`,
          [requestId, nextCycle, userId]
        );
      }

      const testNames: any[] = await query(`SELECT test_name FROM test_master WHERE id IN (${toAdd.join(',')})`);
      const namesStr = testNames.map((x: any) => x.test_name).join(', ');

      await query(
        `INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
         VALUES (?, ?, 'ADD_TESTS_REAPPROVAL', 'test_request', ?, ?, ?, NOW())`,
        [
          req.lab_id,
          userId,
          requestId,
          req.request_no,
          JSON.stringify({
            tests_count: toAdd.length,
            tests: namesStr,
            pic,
            comment: addComment || '',
          }),
        ]
      );

      return NextResponse.json({
        success: true,
        message: `Added ${toAdd.length} test(s) to requisition. Sent for re-approval.`,
        count: toAdd.length,
        state: 'REAPPROVAL',
      });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating request:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
