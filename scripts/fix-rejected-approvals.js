const mysql = require('mysql2/promise');

const TARGET_HOSTS = ['localhost', '10.0.7.25'];

const VIEW_SQL = `
CREATE OR REPLACE VIEW vw_pending_approvals_inbox AS
SELECT
  rah.id AS approval_id,
  tr.lab_id AS lab_id,
  lm.lab_code AS lab_code,
  tr.id AS request_id,
  tr.request_no AS request_no,
  rah.approval_stage AS approval_stage,
  rah.cycle_number AS cycle_number,
  rah.role_code AS role_code,
  rah.approver_id AS approver_id,
  app.full_name AS approver_name,
  req.full_name AS requestor_name,
  pm.model_name AS model_name,
  tr.criticality AS criticality,
  tr.request_date AS request_date
FROM request_approval_history rah
JOIN test_request tr
  ON rah.request_id = tr.id
  AND tr.active = 1
  AND tr.state IN ('PENDING', 'REAPPROVAL', 'REPORT_PENDING')
JOIN lab_master lm ON tr.lab_id = lm.id
JOIN user_master req ON tr.requestor_id = req.id
JOIN user_master app ON rah.approver_id = app.id
LEFT JOIN product_model pm ON tr.model_id = pm.id
WHERE rah.decision = 'pending' AND rah.active = 1;
`;

const PROC_SQL = `
CREATE PROCEDURE sp_evaluate_request_approval(
    IN p_approval_id BIGINT UNSIGNED,
    IN p_approver_id BIGINT UNSIGNED,
    IN p_decision ENUM('approved','returned','rejected'),
    IN p_comment TEXT
)
BEGIN
    DECLARE v_req_id BIGINT UNSIGNED;
    DECLARE v_pending_count INT;
    DECLARE v_stage VARCHAR(20);
    DECLARE v_lab_id BIGINT UNSIGNED;
    DECLARE v_req_no VARCHAR(40);
    DECLARE v_current_state VARCHAR(40);

    SELECT request_id, approval_stage INTO v_req_id, v_stage
    FROM request_approval_history
    WHERE id = p_approval_id AND decision = 'pending' AND active = 1;

    IF v_req_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Approval record not found or already processed';
    END IF;

    SELECT lab_id, request_no, state INTO v_lab_id, v_req_no, v_current_state
    FROM test_request WHERE id = v_req_id;

    IF v_current_state NOT IN ('PENDING', 'REAPPROVAL', 'REPORT_PENDING') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Requisition is not in an approvable state';
    END IF;

    UPDATE request_approval_history
    SET decision = p_decision, comment = p_comment, action_timestamp = NOW(), updated_by = p_approver_id
    WHERE id = p_approval_id;

    IF p_decision = 'returned' THEN
        UPDATE test_request SET state = 'RETURNED', updated_by = p_approver_id WHERE id = v_req_id;
        UPDATE request_approval_history
        SET active = 0, updated_by = p_approver_id, updated_at = NOW()
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND id != p_approval_id;
    ELSEIF p_decision = 'rejected' THEN
        UPDATE test_request SET state = 'REJECTED', updated_by = p_approver_id WHERE id = v_req_id;
        UPDATE request_approval_history
        SET active = 0, updated_by = p_approver_id, updated_at = NOW()
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND id != p_approval_id;
    ELSEIF p_decision = 'approved' THEN
        SELECT COUNT(*) INTO v_pending_count
        FROM request_approval_history
        WHERE request_id = v_req_id AND approval_stage = v_stage AND decision = 'pending' AND active = 1;

        IF v_pending_count = 0 THEN
            IF v_stage = 'reapproval' OR v_current_state = 'REAPPROVAL' THEN
                UPDATE test_request SET state = 'RECEIVED', updated_by = p_approver_id WHERE id = v_req_id;
            ELSEIF v_stage = 'request' THEN
                UPDATE test_request SET state = 'APPROVED', updated_by = p_approver_id WHERE id = v_req_id;
            ELSEIF v_stage = 'report' THEN
                UPDATE test_request SET state = 'CLOSED', closed_at = NOW(), updated_by = p_approver_id WHERE id = v_req_id;
            END IF;
        END IF;
    END IF;

    INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
    VALUES (v_lab_id, p_approver_id, CONCAT('APPROVAL_', UPPER(p_decision)), 'test_request', v_req_id, v_req_no, JSON_OBJECT('decision', p_decision, 'comment', p_comment), NOW());
END
`;

async function runOnHost(host) {
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';
  const port = Number(process.env.DB_PORT) || 3306;

  console.log(`\nUpdating ${database} on ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 5000,
  });

  try {
    const [cleanupRes] = await conn.query(
      `UPDATE request_approval_history rah
       JOIN test_request tr ON rah.request_id = tr.id
       SET rah.active = 0
       WHERE rah.decision = 'pending'
         AND rah.active = 1
         AND tr.state NOT IN ('PENDING', 'REAPPROVAL', 'REPORT_PENDING')`
    );
    console.log(`  ✓ Deactivated ${cleanupRes.affectedRows} stale pending approval row(s)`);

    await conn.query(VIEW_SQL);
    console.log(`  ✓ Updated vw_pending_approvals_inbox`);

    await conn.query(`DROP PROCEDURE IF EXISTS sp_evaluate_request_approval`);
    await conn.query(PROC_SQL);
    console.log(`  ✓ Updated sp_evaluate_request_approval`);
  } finally {
    await conn.end();
  }
}

(async () => {
  for (const host of TARGET_HOSTS) {
    try {
      await runOnHost(host);
    } catch (err) {
      console.error(`  ✗ Failed on ${host}:`, err.message);
      process.exitCode = 1;
    }
  }
})();
