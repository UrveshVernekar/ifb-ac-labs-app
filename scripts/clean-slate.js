const mysql = require('mysql2/promise');

async function cleanSlate() {
  require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

  const host = process.env.DB_HOST || '10.0.7.25';
  const user = process.env.DB_USER || 'iotacuser';
  const password = process.env.DB_PASSWORD || 'Iot@2026#$';
  const database = process.env.DB_NAME || 'lab_db';

  console.log(`Connecting to ${database} on ${host}...`);
  const conn = await mysql.createConnection({ host, user, password, database });

  const tablesToClear = [
    'schedule_delay_log',
    'schedule_block_history',
    'schedule_block',
    'test_raw_file',
    'ncr_attachment',
    'ncr_action_log',
    'ncr_record',
    'report_library_entry',
    'shipping_report_photo',
    'shipping_report',
    'inspection_finding',
    'inspection_attachment',
    'inspection_report',
    'request_approval_history',
    'audit_log',
    'user_notification',
    'data_share_grant',
    'special_request',
    'test_request_serial',
    'test_request_part',
    'test_request_item',
    'test_request',
    'app_sequence',
  ];

  await conn.query('SET FOREIGN_KEY_CHECKS = 0;');

  for (const table of tablesToClear) {
    await conn.query(`TRUNCATE TABLE \`${table}\`;`);
    console.log(`  ✓ Cleared ${table}`);
  }

  await conn.query('UPDATE app_sequence SET current_val = 0;');
  console.log('  ✓ Reset app_sequence current_val to 0');

  await conn.query('SET FOREIGN_KEY_CHECKS = 1;');

  await conn.end();
  console.log('\n[SUCCESS] Clean slate completed! All master data preserved.');
}

cleanSlate().catch((err) => {
  console.error('[ERROR] Failed to reset database:', err.message);
  process.exit(1);
});
