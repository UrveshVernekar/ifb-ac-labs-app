const mysql = require('mysql2/promise');

const TARGET_HOSTS = ['localhost', '10.0.7.25'];

async function migrateHost(host) {
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';
  const port = Number(process.env.DB_PORT) || 3306;

  console.log(`\nMigrating ${database} on ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 5000,
  });

  try {
    // 1. test_request Advance Request columns
    const [trCols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema = ? AND table_name = 'test_request'`,
      [database]
    );
    const trSet = new Set(trCols.map((c) => c.COLUMN_NAME));
    const trAdditions = [
      ['is_advance_request', `ALTER TABLE test_request ADD COLUMN is_advance_request TINYINT(1) NOT NULL DEFAULT 0 AFTER criticality`],
      ['ar_details_completed', `ALTER TABLE test_request ADD COLUMN ar_details_completed TINYINT(1) NOT NULL DEFAULT 0 AFTER is_advance_request`],
      ['ar_notify_method', `ALTER TABLE test_request ADD COLUMN ar_notify_method ENUM('manual','auto') NULL DEFAULT 'manual' AFTER ar_details_completed`],
      ['ar_notify_days', `ALTER TABLE test_request ADD COLUMN ar_notify_days SMALLINT UNSIGNED NULL AFTER ar_notify_method`],
      ['ar_notified_at', `ALTER TABLE test_request ADD COLUMN ar_notified_at DATETIME NULL AFTER ar_notify_days`],
    ];
    for (const [col, sql] of trAdditions) {
      if (!trSet.has(col)) {
        await conn.query(sql);
        console.log(`  ✓ ${host}: added ${col} to test_request`);
      } else {
        console.log(`  - ${host}: test_request.${col} already exists`);
      }
    }

    // 2. special_request enhancements
    await conn.query(
      `ALTER TABLE special_request
       MODIFY COLUMN urgency ENUM('Normal','High','Emergency','Critical') NOT NULL DEFAULT 'Normal',
       MODIFY COLUMN state ENUM('PENDING','APPROVED','PLACED','RETURNED','REJECTED') NOT NULL DEFAULT 'PENDING'`
    );
    const [srCols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema = ? AND table_name = 'special_request'`,
      [database]
    );
    const srSet = new Set(srCols.map((c) => c.COLUMN_NAME));
    const srAdditions = [
      ['facility_ids', `ALTER TABLE special_request ADD COLUMN facility_ids VARCHAR(100) NULL AFTER facility_id`],
      ['linked_request_id', `ALTER TABLE special_request ADD COLUMN linked_request_id BIGINT UNSIGNED NULL AFTER urgency`],
      ['linked_test_ids', `ALTER TABLE special_request ADD COLUMN linked_test_ids VARCHAR(255) NULL AFTER linked_request_id`],
      ['rd_approver_id', `ALTER TABLE special_request ADD COLUMN rd_approver_id BIGINT UNSIGNED NULL AFTER linked_test_ids`],
    ];
    for (const [col, sql] of srAdditions) {
      if (!srSet.has(col)) {
        await conn.query(sql);
        console.log(`  ✓ ${host}: added ${col} to special_request`);
      } else {
        console.log(`  - ${host}: special_request.${col} already exists`);
      }
    }

    // 3. special_request_approval table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS special_request_approval (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        special_request_id BIGINT UNSIGNED NOT NULL,
        cycle_number SMALLINT UNSIGNED NOT NULL DEFAULT 1,
        role_code VARCHAR(20) NOT NULL,
        approver_id BIGINT UNSIGNED NULL,
        decision ENUM('pending','approved','returned','rejected') NOT NULL DEFAULT 'pending',
        comment TEXT NULL,
        action_timestamp DATETIME NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_by BIGINT UNSIGNED NOT NULL,
        PRIMARY KEY (id),
        KEY idx_sra_special (special_request_id, active),
        KEY idx_sra_role_decision (role_code, decision, active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log(`  ✓ ${host}: ensured special_request_approval table`);

    // 4. special_request_attachment table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS special_request_attachment (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        special_request_id BIGINT UNSIGNED NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(150) DEFAULT NULL,
        file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
        storage_path VARCHAR(500) NOT NULL,
        uploaded_by BIGINT UNSIGNED NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_sr_att_req (special_request_id, active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log(`  ✓ ${host}: ensured special_request_attachment table`);
  } finally {
    await conn.end();
  }
}

(async () => {
  for (const host of TARGET_HOSTS) {
    try {
      await migrateHost(host);
    } catch (err) {
      console.error(`  ✗ ${host} failed:`, err.message);
    }
  }
})();
