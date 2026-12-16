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
    await conn.query(`
      CREATE TABLE IF NOT EXISTS test_request_ar_notification_log (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        request_id BIGINT UNSIGNED NOT NULL,
        notify_type ENUM('manual','auto') NOT NULL DEFAULT 'manual',
        sent_by BIGINT UNSIGNED NULL,
        recipient_email VARCHAR(255) NULL,
        email_sent TINYINT(1) NOT NULL DEFAULT 0,
        error_message TEXT NULL,
        sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_ar_notif_req (request_id, sent_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log(`  ✓ ${host}: ensured test_request_ar_notification_log table`);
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
