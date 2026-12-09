const mysql = require('mysql2/promise');

const TARGET_HOSTS = ['localhost', '10.0.7.25'];

async function migrateHost(host) {
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';
  const port = Number(process.env.DB_PORT) || 3306;

  console.log(`\nUpdating test_master on ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 5000,
  });

  try {
    await conn.query(`
      ALTER TABLE test_master
        MODIFY COLUMN install_minutes INT UNSIGNED NOT NULL DEFAULT 0,
        MODIFY COLUMN condition_minutes INT UNSIGNED NOT NULL DEFAULT 0,
        MODIFY COLUMN buffer_minutes INT UNSIGNED NOT NULL DEFAULT 0
    `);
    const [res] = await conn.query(`
      UPDATE test_master
      SET install_minutes = 0, condition_minutes = 0, buffer_minutes = 0
    `);
    console.log(`  ✓ ${host}: defaults set to 0 and ${res.affectedRows} test_master rows updated`);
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
