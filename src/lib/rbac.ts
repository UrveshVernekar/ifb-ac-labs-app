import { RoleCode, User } from '@/types';

export interface RoleMeta {
  code: RoleCode;
  name: string;
  description: string;
  badgeVariant: 'default' | 'secondary' | 'outline' | 'destructive';
}

export const ROLES: Record<RoleCode, RoleMeta> = {
  SUPER_ADMIN: {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Global system governance, multi-lab management, role simulation & audit',
    badgeVariant: 'destructive',
  },
  HOD: {
    code: 'HOD',
    name: 'QA HOD',
    description: 'Quality Assurance Head of Department with approval authorities',
    badgeVariant: 'default',
  },
  INC: {
    code: 'INC',
    name: 'Lab Incharge',
    description: 'Laboratory Incharge with chamber custody, scheduling & decisions',
    badgeVariant: 'default',
  },
  RD: {
    code: 'RD',
    name: 'R&D Engineer',
    description: 'Research & Development Design / Electronics Engineer',
    badgeVariant: 'secondary',
  },
  TECH: {
    code: 'TECH',
    name: 'Lab Technician',
    description: 'Operating technician executing test runs and logging delays',
    badgeVariant: 'secondary',
  },
  OPR: {
    code: 'OPR',
    name: 'Inspection Operator',
    description: 'Pre-test visual and electrical inspection operator',
    badgeVariant: 'outline',
  },
  LOG: {
    code: 'LOG',
    name: 'Logistics PIC',
    description: 'Sample transit, warehouse posting and storekeeper PIC',
    badgeVariant: 'outline',
  },
  REQ: {
    code: 'REQ',
    name: 'Test Requestor',
    description: 'Engineering requestor submitting test requisitions',
    badgeVariant: 'secondary',
  },
};

// Strict check: Only SUPER_ADMIN can simulate roles
export function canSimulate(actualRole: RoleCode | string): boolean {
  return actualRole === 'SUPER_ADMIN';
}

// Module access matrix
export const MODULE_PERMISSIONS: Record<string, RoleCode[]> = {
  'dashboard': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'TECH', 'OPR', 'LOG', 'REQ'],
  'live-status': ['SUPER_ADMIN', 'HOD', 'INC', 'RD'],
  'requests': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'LOG', 'REQ'],
  'special-request': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'LOG', 'REQ'],
  'raise-request': ['SUPER_ADMIN', 'INC', 'REQ'],
  'approvals': ['SUPER_ADMIN', 'HOD', 'RD', 'LOG'],
  'calendar': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'TECH', 'OPR', 'LOG', 'REQ'],
  'my-tests': ['SUPER_ADMIN', 'TECH', 'INC'],
  'ncr': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'TECH'],
  'inspection': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'TECH', 'OPR'],
  'shipping': ['SUPER_ADMIN', 'HOD', 'INC', 'TECH'],
  'library': ['SUPER_ADMIN', 'HOD', 'INC', 'RD', 'LOG', 'REQ'],
  'trends': ['SUPER_ADMIN', 'HOD', 'INC'],
  'analytics': ['SUPER_ADMIN', 'HOD', 'INC'],
  'admin': ['SUPER_ADMIN', 'INC'],
  'super-admin': ['SUPER_ADMIN'],
};

export function hasModuleAccess(role: RoleCode, moduleKey: string): boolean {
  if (role === 'SUPER_ADMIN') return true;
  const allowed = MODULE_PERMISSIONS[moduleKey] || [];
  return allowed.includes(role);
}

export function hasRole(currentRole: RoleCode, allowedRoles: RoleCode[]): boolean {
  if (currentRole === 'SUPER_ADMIN') return true;
  return allowedRoles.includes(currentRole);
}
