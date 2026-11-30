const fs = require('fs');
const path = require('path');

const targetFile = path.resolve(__dirname, '../docker/initdb/01-init.sql');

if (!fs.existsSync(targetFile)) {
  console.error('File not found:', targetFile);
  process.exit(1);
}

let sql = fs.readFileSync(targetFile, 'utf8');

const transactionalTables = [
  'app_sequence',
  'audit_log',
  'request_approval_history',
  'schedule_block',
  'schedule_block_history',
  'schedule_delay_log',
  'test_raw_file',
  'ncr_attachment',
  'ncr_action_log',
  'ncr_record',
  'report_library_entry',
  'shipping_report_photo',
  'shipping_report',
  'shipping_test_sequence',
  'inspection_finding',
  'inspection_attachment',
  'inspection_report',
  'user_notification',
  'data_share_grant',
  'special_request',
  'test_request_serial',
  'test_request_part',
  'test_request_item',
  'test_request',
];

console.log('Sanitizing transactional data from 01-init.sql...');

// 1. Remove INSERT INTO for transactional tables
transactionalTables.forEach((table) => {
  const insertRegex = new RegExp(`INSERT INTO \`${table}\` VALUES [^;]+;\\r?\\n?`, 'g');
  if (insertRegex.test(sql)) {
    sql = sql.replace(insertRegex, '');
    console.log(`  ✓ Removed INSERT INTO for \`${table}\``);
  }

  // 2. Reset AUTO_INCREMENT on CREATE TABLE for transactional tables
  const createTableRegex = new RegExp(`(CREATE TABLE \`${table}\`[\\s\\S]*?\\) ENGINE=InnoDB) AUTO_INCREMENT=\\d+ `, 'g');
  if (createTableRegex.test(sql)) {
    sql = sql.replace(createTableRegex, '$1 ');
    console.log(`  ✓ Reset AUTO_INCREMENT for \`${table}\``);
  }
});

fs.writeFileSync(targetFile, sql, 'utf8');
console.log('[SUCCESS] 01-init.sql has been sanitized cleanly.');
