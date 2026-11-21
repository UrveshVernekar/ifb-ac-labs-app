import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const labId = Number(searchParams.get('labId')) || 1;

    // 1. Live Facility Monitor
    const liveFacilities = await query(`
      SELECT 
        facility_id, facility_code, facility_name, block_id, block_status,
        request_no, model_code, model_name, test_name, technician_name,
        planned_start, planned_end, actual_start, elapsed_minutes, total_delay_minutes
      FROM vw_live_facility_status
      WHERE lab_id = ?
    `, [labId]);

    // 2. Request Counts by State
    const requestStats = await query(`
      SELECT 
        COUNT(CASE WHEN state = 'PENDING' THEN 1 END) AS pending_approvals,
        COUNT(CASE WHEN state = 'APPROVED' THEN 1 END) AS approved,
        COUNT(CASE WHEN state = 'RECEIVED' THEN 1 END) AS received,
        COUNT(CASE WHEN state = 'SCHEDULED' THEN 1 END) AS scheduled,
        COUNT(CASE WHEN state = 'IN_TESTING' THEN 1 END) AS in_testing,
        COUNT(CASE WHEN state = 'TESTS_DONE' THEN 1 END) AS tests_done,
        COUNT(CASE WHEN state = 'CLOSED' THEN 1 END) AS closed,
        COUNT(*) AS total_requests
      FROM test_request
      WHERE lab_id = ? AND active = 1
    `, [labId]);

    // 3. Open NCRs Count
    const ncrStats = await query(`
      SELECT 
        COUNT(CASE WHEN status != 'Closed' THEN 1 END) AS open_ncrs,
        COUNT(CASE WHEN severity = 'Critical' AND status != 'Closed' THEN 1 END) AS critical_ncrs
      FROM ncr_record
      WHERE lab_id = ? AND active = 1
    `, [labId]);

    // 4. Recent Requests
    const recentRequests = await query(`
      SELECT 
        tr.id, tr.request_no, tr.request_date, tr.criticality, tr.state,
        tr.event_type, pm.model_name, req.full_name AS requestor_name
      FROM test_request tr
      JOIN user_master req ON tr.requestor_id = req.id
      LEFT JOIN product_model pm ON tr.model_id = pm.id
      WHERE tr.lab_id = ? AND tr.active = 1
      ORDER BY tr.request_date DESC
      LIMIT 10
    `, [labId]);

    return NextResponse.json({
      facilities: liveFacilities,
      stats: requestStats[0] || {},
      ncrStats: ncrStats[0] || {},
      recentRequests,
    });
  } catch (error: any) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
