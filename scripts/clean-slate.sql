-- =====================================================================
-- IFB AC LABS - CLEAN SLATE SCRIPT
-- Clears all transactional test requests, chamber schedules, delays,
-- defect records, and approvals while keeping all master data intact.
-- =====================================================================

USE `lab_db`;

-- 1. Temporarily disable foreign key constraints to allow truncating
SET FOREIGN_KEY_CHECKS = 0;

-- 2. Clear Execution & Shop-Floor Schedule Data
TRUNCATE TABLE `schedule_delay_log`;
TRUNCATE TABLE `schedule_block_history`;
TRUNCATE TABLE `schedule_block`;
TRUNCATE TABLE `test_raw_file`;

-- 3. Clear NCR Quality Defect & Action Data
TRUNCATE TABLE `ncr_attachment`;
TRUNCATE TABLE `ncr_action_log`;
TRUNCATE TABLE `ncr_record`;

-- 4. Clear Reports & Inspection Transactions
TRUNCATE TABLE `report_library_entry`;
TRUNCATE TABLE `shipping_report_photo`;
TRUNCATE TABLE `shipping_report`;
TRUNCATE TABLE `inspection_finding`;
TRUNCATE TABLE `inspection_attachment`;
TRUNCATE TABLE `inspection_report`;

-- 5. Clear Approvals & Workflow History
TRUNCATE TABLE `request_approval_history`;
TRUNCATE TABLE `audit_log`;
TRUNCATE TABLE `user_notification`;
TRUNCATE TABLE `data_share_grant`;
TRUNCATE TABLE `special_request`;

-- 6. Clear Requisition Data (Items, Serials, Parts, Header)
TRUNCATE TABLE `test_request_serial`;
TRUNCATE TABLE `test_request_part`;
TRUNCATE TABLE `test_request_item`;
TRUNCATE TABLE `test_request`;

-- 7. Reset Requisition Numbering Sequence (Next request will start at 00001)
UPDATE `app_sequence` SET `current_val` = 0;

-- 8. Re-enable foreign key constraints
SET FOREIGN_KEY_CHECKS = 1;

-- Verification check:
SELECT 'Clean slate completed successfully! Ready for fresh requisitions.' AS `STATUS`;
