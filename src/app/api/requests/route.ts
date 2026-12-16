import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { resolveOrCreateProductModel } from '@/lib/models';
import { processDueAdvanceRequestReminders } from '@/lib/ar-reminders';

export async function GET(request: NextRequest) {
  try {
    processDueAdvanceRequestReminders().catch(() => {});
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;
    const state = searchParams.get('state');

    let sql = `
      SELECT 
        tr.id, tr.lab_id, lm.lab_code, tr.request_no, tr.request_date,
        tr.criticality, tr.is_advance_request, tr.ar_details_completed, tr.state, tr.need_by_date, tr.submission_type,
        pm.model_code, pm.model_name, trp.part_name,
        req.full_name AS requestor_name, req.department AS requestor_dept,
        tr.event_type, tr.purpose, tr.created_at
      FROM test_request tr
      JOIN lab_master lm ON tr.lab_id = lm.id
      JOIN user_master req ON tr.requestor_id = req.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      LEFT JOIN test_request_part trp ON tr.id = trp.request_id AND trp.active = 1
      WHERE tr.lab_id = ? AND tr.active = 1
    `;
    const params: any[] = [labId];

    if (state && state !== 'ALL') {
      sql += ` AND tr.state = ?`;
      params.push(state);
    }

    sql += ` ORDER BY tr.request_date DESC`;

    const requests = await query(sql, params);
    return NextResponse.json(requests);
  } catch (error: any) {
    console.error('Error fetching requests:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      lab_id = 1,
      requestor_id = 1,
      criticality = 'Medium',
      need_by_date,
      submission_type = 'product',
      model_id,
      model_no,
      model_name,
      rd_approver_id,
      sample_count = 1,
      product_make = 'IFB',
      reservation_no,
      reservation_date,
      sample_posting,
      event_type = 'DV (Design)',
      event_other,
      change_desc,
      special_instruction,
      standard_ref = 'IFB Standard',
      purpose,
      additional_details,
      full_loaded = 'YES',
      full_loaded_remarks,
      is_draft = false,
      serials = [],
      part = null,
      tests = [],
      is_advance_request = false,
      ar_notify_method = 'manual',
      ar_notify_days = null,
    } = body;

    const resolvedModelId =
      submission_type === 'product'
        ? await resolveOrCreateProductModel({
            modelId: model_id,
            modelNo: model_no,
            modelName: model_name,
            brand: product_make,
            userId: Number(requestor_id) || 1,
          })
        : null;

    // Call stored procedure to create request
    const sql = `CALL sp_create_test_request(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, @out_id, @out_no);`;
    await query(sql, [
      lab_id,
      requestor_id,
      criticality,
      need_by_date || null,
      submission_type,
      resolvedModelId,
      reservation_no || null,
      event_type,
      change_desc || null,
      special_instruction || null,
      purpose || null,
      full_loaded,
      is_draft ? 1 : 0,
    ]);

    const outResult = await query<any[]>(`SELECT @out_id AS request_id, @out_no AS request_no;`);
    const createdId = outResult[0]?.request_id;
    const createdNo = outResult[0]?.request_no;

    if (!createdId) {
      throw new Error('Failed to generate request sequence');
    }

    const isAR = Boolean(is_advance_request);
    const hasCompleteMachineDetails =
      submission_type === 'product'
        ? Boolean(
            resolvedModelId &&
              reservation_no?.trim() &&
              reservation_date &&
              serials.some((s: any) => s.serial_no?.trim())
          )
        : Boolean(part?.part_no?.trim() && reservation_no?.trim() && reservation_date);
    const arDetailsCompleted = isAR ? (hasCompleteMachineDetails ? 1 : 0) : 1;
    const normalizedNotifyMethod = ar_notify_method === 'auto' ? 'auto' : 'manual';
    const normalizedNotifyDays =
      normalizedNotifyMethod === 'auto' && [3, 5, 7].includes(Number(ar_notify_days))
        ? Number(ar_notify_days)
        : null;

    // Update extended request metadata columns
    await query(
      `UPDATE test_request
       SET rd_approver_id = ?,
           is_advance_request = ?,
           ar_details_completed = ?,
           ar_notify_method = ?,
           ar_notify_days = ?,
           sample_count = ?,
           product_make = ?,
           reservation_date = ?,
           sample_posting = ?,
           event_other = ?,
           standard_ref = ?,
           additional_details = ?,
           full_loaded_remarks = ?
       WHERE id = ?`,
      [
        rd_approver_id ? Number(rd_approver_id) : null,
        isAR ? 1 : 0,
        arDetailsCompleted,
        isAR ? normalizedNotifyMethod : null,
        isAR ? normalizedNotifyDays : null,
        Math.max(1, Number(sample_count) || 1),
        product_make?.trim() || 'IFB',
        reservation_date || null,
        sample_posting?.trim() || null,
        event_other?.trim() || null,
        standard_ref?.trim() || 'IFB Standard',
        additional_details?.trim() || null,
        full_loaded_remarks?.trim() || null,
        createdId,
      ]
    );

    // Insert part submission details if provided
    if (submission_type === 'part' && part && (part.part_no?.trim() || part.part_name?.trim())) {
      await query(
        `INSERT INTO test_request_part (
          request_id, part_no, part_name, sample_qty, is_reserved, supplier_name, supplier_location, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          createdId,
          part.part_no?.trim() || '',
          part.part_name?.trim() || '',
          Math.max(0, Number(part.sample_qty) || 1),
          part.is_reserved === 'Yes' ? 'Yes' : 'No',
          part.supplier_name?.trim() || null,
          part.supplier_location?.trim() || null,
          requestor_id,
        ]
      );
    }

    // Insert serial numbers
    for (const s of serials) {
      if (s.serial_no?.trim()) {
        await query(
          `INSERT INTO test_request_serial (request_id, unit_type, serial_no, created_by) VALUES (?, ?, ?, ?)`,
          [createdId, s.unit_type || 'IDU', s.serial_no.trim(), requestor_id]
        );
      }
    }

    // Insert test line items
    for (const t of tests) {
      if (t.test_id) {
        await query(
          `INSERT INTO test_request_item (request_id, test_id, ikit_length, created_by) VALUES (?, ?, ?, ?)`,
          [createdId, t.test_id, t.ikit_length || '3.0m', requestor_id]
        );
      }
    }

    // If not draft, initialize stage-gate approvals (HOD, RD, LOG)
    if (!is_draft) {
      // Find default approvers
      const hodUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 2 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [lab_id]);
      const rdUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 4 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [lab_id]);
      const logUser = await query<any[]>(`SELECT user_id FROM lab_user_role WHERE role_id = 7 AND (lab_id = ? OR lab_id IS NULL) LIMIT 1`, [lab_id]);

      const approverRoles = [
        { role: 'HOD', id: hodUser[0]?.user_id || 2 },
        { role: 'RD', id: rd_approver_id ? Number(rd_approver_id) : (rdUser[0]?.user_id || 5) },
      ];
      if (!isAR || arDetailsCompleted === 1) {
        approverRoles.push({ role: 'LOG', id: logUser[0]?.user_id || 6 });
      }

      for (const ar of approverRoles) {
        await query(
          `INSERT INTO request_approval_history (request_id, approval_stage, cycle_number, role_code, approver_id, decision, created_by)
           VALUES (?, 'request', 1, ?, ?, 'pending', ?)`,
          [createdId, ar.role, ar.id, requestor_id]
        );
      }
    }

    return NextResponse.json({
      success: true,
      id: createdId,
      request_id: createdId,
      request_no: createdNo,
    });
  } catch (error: any) {
    console.error('Error creating request:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
