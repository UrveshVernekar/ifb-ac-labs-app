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
    const [cols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema = ? AND table_name = 'test_request'`,
      [database]
    );
    const colSet = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!colSet.has('rd_approver_id')) {
      await conn.query(
        `ALTER TABLE test_request ADD COLUMN rd_approver_id BIGINT UNSIGNED NULL AFTER model_id`
      );
      console.log(`  ✓ ${host}: added rd_approver_id to test_request`);
    } else {
      console.log(`  - ${host}: rd_approver_id already exists`);
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS test_request_attachment (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        request_id BIGINT UNSIGNED NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(150) DEFAULT NULL,
        file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
        storage_path VARCHAR(500) NOT NULL,
        uploaded_by BIGINT UNSIGNED NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_att_req (request_id, active),
        CONSTRAINT fk_tra_req FOREIGN KEY (request_id) REFERENCES test_request (id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log(`  ✓ ${host}: ensured test_request_attachment table exists`);
  } finally {
    await conn.end();
  }
}

(async () => {
  for (const host of TARGET_HOSTS) {
    try {
      await migrateHost(host);
    } catch (err) {
      console.error(`  ✗ Failed on ${host}:`, err.message);
      process.exitCode = 1;
    }
  }
})();
