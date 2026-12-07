// =============================================================================
// Core TypeScript Definitions for Multi-Lab Management Portal (lab_db)
// =============================================================================

export type RoleCode = 
  | 'SUPER_ADMIN' 
  | 'HOD' 
  | 'INC' 
  | 'RD' 
  | 'TECH' 
  | 'OPR' 
  | 'LOG' 
  | 'REQ';

export interface User {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone?: string;
  department: string;
  active: number;
}

export interface UserRoleMapping {
  id: number;
  lab_id: number | null;
  user_id: number;
  role_id: number;
  role_code: RoleCode;
  role_name: string;
  is_primary: number;
}

export interface Lab {
  id: number;
  lab_code: string;
  lab_name: string;
  division: string;
  location: string;
  incharge_user_id: number | null;
  incharge_name?: string;
  incharge_email?: string;
  description?: string;
  total_facilities?: number;
  active_test_requests?: number;
  active: number;
}

export interface LabFacility {
  id: number;
  lab_id: number;
  facility_code: string;
  facility_name: string;
  facility_type: string;
  location_line?: string;
  is_operational: number;
}

export interface LabSetting {
  id: number;
  lab_id: number;
  work_start_minute: number;
  work_end_minute: number;
  sunday_off: number;
  cascade_mode: 'ripple' | 'push';
  auto_accept_prepone: number;
  retention_years: number;
  mail_cc_incharge: number;
  mail_cc_requestor: number;
  mail_cc_hod: number;
  reapp_logistics?: number;
  displaced_owner_approval?: number;
  log_reminders?: number;
  extend_all?: number;
  parallel_both?: number;
}

export type TestExecutionType = 'CHAMBER' | 'EXTERNAL_LAB' | 'OFFLINE_BENCH';

export interface TestMaster {
  id: number;
  lab_id: number;
  category_id: number;
  category_name?: string;
  test_code: string;
  test_name: string;
  run_minutes: number;
  duration_15m_minutes?: number | null;
  install_minutes: number;
  condition_minutes: number;
  buffer_minutes: number;
  test_condition?: string;
  idu_db_temp?: number | null;
  idu_wb_temp?: number | null;
  odu_db_temp?: number | null;
  odu_wb_temp?: number | null;
  test_mode?: string;
  execution_type: TestExecutionType;
  ikit_applicable: number;
  standard_ref?: string;
  note?: string;
  active: number;
}

export interface TestResultTemplate {
  id: number;
  test_id: number;
  item_kind: 'FIELD' | 'IMAGE';
  item_key: string;
  item_label: string;
  unit?: string | null;
  data_type: 'number' | 'text' | 'image' | 'file';
  is_required: number;
  min_val?: number | null;
  max_val?: number | null;
  spec_key?: string | null;
  active: number;
}

export type RequestState = 
  | 'DRAFT' 
  | 'PENDING' 
  | 'RETURNED' 
  | 'REJECTED' 
  | 'APPROVED' 
  | 'RECEIVED' 
  | 'REAPPROVAL' 
  | 'SCHEDULED' 
  | 'IN_TESTING' 
  | 'TESTS_DONE' 
  | 'REPORT_PENDING' 
  | 'CLOSED';

export type Criticality = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TestRequest {
  id: number;
  lab_id: number;
  lab_code?: string;
  request_no: string;
  request_date: string;
  requestor_id: number;
  requestor_name?: string;
  requestor_dept?: string;
  requestor_email?: string;
  requestor_phone?: string;
  criticality: Criticality;
  need_by_date?: string;
  submission_type: 'product' | 'part';
  model_id?: number;
  model_code?: string;
  model_name?: string;
  sample_count?: number;
  product_make?: string;
  part_name?: string;
  reservation_no?: string;
  reservation_date?: string;
  sample_posting?: string;
  event_type: string;
  event_other?: string;
  change_desc?: string;
  special_instruction?: string;
  standard_ref: string;
  purpose?: string;
  additional_details?: string;
  full_loaded: 'YES' | 'NO';
  full_loaded_remarks?: string;
  state: RequestState;
  received_at?: string;
  received_by?: number;
  receive_remarks?: string;
  closed_at?: string;
  force_closed: number;
  force_close_reason?: string;
  active: number;
  created_at: string;
}

export interface TestRequestItem {
  id: number;
  request_id: number;
  test_id: number;
  test_code?: string;
  test_name?: string;
  ikit_length: string;
  status: 'unscheduled' | 'scheduled' | 'inprogress' | 'ended' | 'done';
  assigned_tech_id?: number;
  assigned_tech_name?: string;
  technician_remark?: 'OK' | 'NG';
  technician_notes?: string;
  measured_summary?: string;
  decision?: 'OK' | 'NG';
  decision_comment?: string;
  decided_by?: number;
  decided_at?: string;
  active: number;
}

export interface ScheduleBlock {
  id: number;
  block_id?: number;
  lab_id: number;
  facility_id: number;
  facility_code?: string;
  facility_name?: string;
  block_kind: 'test' | 'special';
  request_item_id?: number;
  special_request_id?: number;
  title: string;
  planned_start: string;
  planned_end: string;
  base_end?: string | null;
  actual_start?: string;
  actual_end?: string;
  status: 'planned' | 'inprogress' | 'delayed' | 'ended' | 'completed' | 'cancelled' | 'locked';
  is_locked: number;
  technician_id?: number;
  technician_name?: string;
  scheduling_mode?: 'auto' | 'manual';
  request_no?: string;
  request_id?: number;
  model_code?: string;
  model_name?: string;
  test_code?: string;
  execution_type?: TestExecutionType;
  technician_remark?: 'OK' | 'NG';
  decision_comment?: string;
  total_delay_minutes?: number;
  delay_reason?: string;
  active?: number;
}

export interface UnscheduledTestItem {
  item_id: number;
  request_id: number;
  request_no: string;
  request_state: string;
  model_code?: string;
  model_name?: string;
  test_id: number;
  test_code: string;
  test_name: string;
  run_minutes: number;
  install_minutes: number;
  condition_minutes: number;
  buffer_minutes: number;
  total_duration_minutes: number;
  capable_facilities?: string;
}

export interface DelayLogRecord {
  id: number;
  block_id: number;
  delay_reason: string;
  delay_minutes: number;
  notes?: string;
  logged_at: string;
  title: string;
  facility_code: string;
  facility_name: string;
  logged_by_name?: string;
}

export interface NCRRecord {
  id: number;
  lab_id: number;
  lab_code?: string;
  ncr_no: string;
  request_id: number;
  request_no?: string;
  model_name?: string;
  request_item_id?: number;
  ncr_source: 'LRR' | 'PRR' | 'TLDR' | 'OQC' | 'Field' | 'DQA';
  severity: 'Minor' | 'Major' | 'Critical';
  title: string;
  problem_description: string;
  why_1?: string;
  why_2?: string;
  why_3?: string;
  containment_action?: string;
  permanent_action?: string;
  preventive_action?: string;
  effectiveness_review?: string;
  responsible_user_id?: number;
  responsible_person?: string;
  status: 'Open' | 'Action in progress' | 'Under review' | 'Closed';
  target_closure_date?: string;
  closed_at?: string;
  created_at: string;
}

export interface InspectionReport {
  id: number;
  lab_id: number;
  report_no: string;
  inspection_date: string;
  shift: 'Shift A' | 'Shift B' | 'Shift C' | 'General';
  technician_id: number;
  submitter_id: number;
  purpose: string;
  model_id: number;
  model_name?: string;
  idu_serial?: string;
  odu_serial?: string;
  has_idu: number;
  has_odu: number;
  auto_result: 'OK' | 'NG';
  final_result: 'OK' | 'NG';
  override_reason?: string;
  approved_by?: number;
  approved_at?: string;
  status: 'draft' | 'submitted' | 'approved';
}

export interface ShippingReport {
  id: number;
  lab_id: number;
  report_no: string;
  report_type: '1st Release' | 'Revision';
  report_date: string;
  prepared_by: number;
  approved_by?: number;
  model_id: number;
  model_name?: string;
  scan_serial?: string;
  platform_idu?: string;
  platform_odu?: string;
  grade?: string;
  event_type: string;
  testing_period?: string;
  test_standard?: string;
  supply_voltage?: string;
  climate_class?: string;
  ikit_length?: string;
  request_id?: number;
  overall_concl: 'OK' | 'NG';
  comments?: string;
  status: 'draft' | 'submitted' | 'approved';
}

export interface ReportLibraryEntry {
  id: number;
  lab_id: number;
  lab_code?: string;
  request_id: number;
  request_no: string;
  model_id: number;
  model_code: string;
  model_name: string;
  file_name: string;
  file_path: string;
  file_size_bytes: number;
  summary?: string;
  total_tests: number;
  ng_tests: number;
  published_at: string;
  published_by?: number;
  publisher_name?: string;
  created_at: string;
}

export interface ModelParametricTrend {
  trend_id: number;
  lab_id: number;
  lab_code?: string;
  model_code: string;
  model_name: string;
  param_key: 'FL' | 'HL' | 'PC' | 'ISEER' | 'CSEC';
  measured_value: number;
  baseline_val: number;
  rated_min: number | null;
  rated_max: number | null;
  variance_from_baseline: number;
  tested_at: string;
  request_no?: string;
}

export interface TrendModelOverview {
  id: number;
  model_code: string;
  model_name: string;
  specs: {
    FL: { min: number | null; max: number | null; base: number; unit: string };
    HL: { min: number | null; max: number | null; base: number; unit: string };
    PC: { min: number | null; max: number | null; base: number; unit: string };
    ISEER: { min: number | null; max: number | null; base: number; unit: string };
    CSEC: { min: number | null; max: number | null; base: number; unit: string };
  };
  entriesCount: number;
  outOfToleranceCount: number;
  latest: {
    tested_at: string;
    FL?: number;
    HL?: number;
    PC?: number;
    ISEER?: number;
    CSEC?: number;
  } | null;
}

export interface TestRequestPart {
  id?: number;
  request_id?: number;
  part_no: string;
  part_name: string;
  sample_qty: number;
  is_reserved: 'Yes' | 'No';
  supplier_name?: string | null;
  supplier_location?: string | null;
}

export interface RequestDetail extends TestRequest {
  serials: { id: number; unit_type: 'IDU' | 'ODU' | 'OTHER'; serial_no: string }[];
  part?: TestRequestPart | null;
  items: (TestRequestItem & {
    test_name: string;
    test_category: string;
    test_code?: string;
    run_minutes?: number;
    install_minutes?: number;
    condition_minutes?: number;
    buffer_minutes?: number;
    facility_code?: string;
    facility_name?: string;
    planned_start?: string;
    planned_end?: string;
  })[];
  timeline: { id: number; action: string; comment?: string; user_name: string; created_at: string; is_override?: boolean; kind?: string }[];
  approvals: { id: number; role_code: string; approver_name: string; decision: string; comment?: string; action_timestamp?: string }[];
  ncrs: NCRRecord[];
  report?: ReportLibraryEntry | null;
}

// -----------------------------------------------------------------------------
// UI & Reusable Component Types
// -----------------------------------------------------------------------------

export type NotificationType = 'SUCCESS' | 'WARNING' | 'ERROR' | 'INFO';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  duration?: number;
  createdAt: number;
}

export interface ColumnConfig<T> {
  key: keyof T | string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  filterType?: 'text' | 'select' | 'date' | 'number';
  filterOptions?: { label: string; value: any }[];
  render?: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  align?: 'left' | 'center' | 'right';
  className?: string;
  hideable?: boolean;
  defaultVisible?: boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnConfig<T>[];
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  enableExport?: boolean;
  exportFileName?: string;
  searchPlaceholder?: string;
  isLoading?: boolean;
  emptyText?: string;
  onRowClick?: (row: T) => void;
  actionRenderer?: (row: T) => React.ReactNode;
}
