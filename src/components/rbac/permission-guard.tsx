"use client";

import React from "react";
import { useAuth } from "@/hooks/use-auth";
import { RoleCode } from "@/types";

export interface PermissionGuardProps {
  requiredRoles?: RoleCode[];
  moduleKey?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionGuard({
  requiredRoles,
  moduleKey,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { effectiveRole, hasAccess, checkRole } = useAuth();

  // 1. Super Admin always has full access
  if (effectiveRole === "SUPER_ADMIN") {
    return <>{children}</>;
  }

  // 2. Module Access Check
  if (moduleKey && !hasAccess(moduleKey)) {
    return <>{fallback}</>;
  }

  // 3. Role List Check
  if (requiredRoles && requiredRoles.length > 0 && !checkRole(requiredRoles)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
