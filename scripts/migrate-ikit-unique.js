const mysql = require('mysql2/promise');

const TARGET_HOSTS = ['localhost', '10.0.7.25'];

async function migrateHost(host) {
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';
  const port = Number(process.env.DB_PORT) || 3306;

  console.log(`\nUpdating test_request_item unique key on ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 5000,
  });

  try {
    const [idxRows] = await conn.query(
      `SHOW INDEX FROM test_request_item WHERE Key_name = 'uk_req_test'`
    );
    const cols = idxRows.map((r) => r.Column_name);
    if (cols.includes('ikit_length')) {
      console.log(`  - ${host}: uk_req_test already includes ikit_length (skipping)`);
      return;
    }

    const [reqIdx] = await conn.query(
      `SHOW INDEX FROM test_request_item WHERE Key_name = 'idx_tri_req'`
    );
    if (reqIdx.length === 0) {
      await conn.query(`ALTER TABLE test_request_item ADD INDEX idx_tri_req (request_id)`);
    }

    await conn.query(`
      ALTER TABLE test_request_item
        DROP INDEX uk_req_test,
        ADD UNIQUE KEY uk_req_test (request_id, test_id, ikit_length, active)
    `);
    console.log(`  ✓ ${host}: updated uk_req_test to (request_id, test_id, ikit_length, active)`);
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
