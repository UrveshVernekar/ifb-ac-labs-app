const mysql = require('mysql2/promise');

const TARGET_HOSTS = ['localhost', '10.0.7.25'];

const COLUMNS_TO_ADD = [
  {
    name: 'sample_count',
    ddl: "ALTER TABLE `test_request` ADD COLUMN `sample_count` INT UNSIGNED NOT NULL DEFAULT 1 AFTER `model_id`",
  },
  {
    name: 'product_make',
    ddl: "ALTER TABLE `test_request` ADD COLUMN `product_make` VARCHAR(80) DEFAULT 'IFB' AFTER `sample_count`",
  },
  {
    name: 'additional_details',
    ddl: "ALTER TABLE `test_request` ADD COLUMN `additional_details` TEXT NULL AFTER `purpose`",
  },
];

async function migrateHost(host) {
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';
  const port = Number(process.env.DB_PORT) || 3306;

  console.log(`\nConnecting to ${database} on ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 5000,
  });

  try {
    const [existingCols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema = ? AND table_name = 'test_request'`,
      [database]
    );
    const colSet = new Set(existingCols.map((r) => r.COLUMN_NAME));

    for (const col of COLUMNS_TO_ADD) {
      if (colSet.has(col.name)) {
        console.log(`  - ${host}: column '${col.name}' already exists (skipping)`);
      } else {
        await conn.query(col.ddl);
        console.log(`  ✓ ${host}: added column '${col.name}'`);
      }
    }
  } finally {
    await conn.end();
  }
}

(async () => {
  for (const host of TARGET_HOSTS) {
    try {
      await migrateHost(host);
    } catch (err) {
      console.error(`  ✗ Failed migrating ${host}:`, err.message);
      process.exitCode = 1;
    }
  }
})();
