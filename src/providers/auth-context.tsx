"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { RoleCode, User, Lab } from "@/types";
import { ROLES, canSimulate, hasModuleAccess, hasRole } from "@/lib/rbac";

interface AuthContextType {
  user: User;
  actualRole: RoleCode;
  simulatedRole: RoleCode | null;
  effectiveRole: RoleCode;
  isSimulating: boolean;
  canSimulate: boolean;
  activeLab: Lab | null;
  currentLab: Lab;
  availableLabs: Lab[];
  setSimulatedRole: (role: RoleCode | null) => void;
  clearSimulation: () => void;
  setActiveLab: (lab: Lab) => void;
  hasAccess: (moduleKey: string) => boolean;
  checkRole: (roles: RoleCode[]) => boolean;
}

// Initial Default User: Super Admin Urvesh Vernekar (10010082, IIOT)
const DEFAULT_USER: User = {
  id: 1,
  employee_code: "10010082",
  full_name: "Urvesh Vernekar",
  email: "urvesh_vernekar@ifbglobal.com",
  phone: "+91 98220 00000",
  department: "IIOT",
  active: 1,
};

const DEFAULT_LAB: Lab = {
  id: 1,
  lab_code: "DQA",
  lab_name: "DQA Testing Laboratory",
  division: "AC",
  location: "Goa Plant 1",
  incharge_user_id: 3,
  description: "Design Quality Assurance Calorimeter & Psychrometric Chambers",
  active: 1,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user] = useState<User>(DEFAULT_USER);
  const actualRole: RoleCode = "SUPER_ADMIN";
  const [simulatedRole, setSimulatedRoleState] = useState<RoleCode | null>(null);
  const [activeLab, setActiveLab] = useState<Lab | null>(DEFAULT_LAB);
  const [availableLabs, setAvailableLabs] = useState<Lab[]>([DEFAULT_LAB]);

  // Load available labs from API or fallback
  useEffect(() => {
    async function fetchLabs() {
      try {
        const res = await fetch("/api/labs");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setAvailableLabs(data);
            if (!activeLab) setActiveLab(data[0]);
          }
        }
      } catch {
        // Fallback to default
      }
    }
    fetchLabs();
  }, []);

  // Secure simulation guard: Only SUPER_ADMIN can trigger simulation
  const setSimulatedRole = (role: RoleCode | null) => {
    if (!canSimulate(actualRole)) {
      console.warn("Unauthorized attempt to activate role simulation");
      return;
    }
    setSimulatedRoleState(role);
  };

  const clearSimulation = () => {
    setSimulatedRoleState(null);
  };

  const effectiveRole: RoleCode = simulatedRole || actualRole;
  const isSimulating = Boolean(simulatedRole && simulatedRole !== actualRole);

  const hasAccess = (moduleKey: string) => {
    return hasModuleAccess(effectiveRole, moduleKey);
  };

  const checkRole = (roles: RoleCode[]) => {
    return hasRole(effectiveRole, roles);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        actualRole,
        simulatedRole,
        effectiveRole,
        isSimulating,
        canSimulate: canSimulate(actualRole),
        activeLab,
        currentLab: activeLab || DEFAULT_LAB,
        availableLabs,
        setSimulatedRole,
        clearSimulation,
        setActiveLab,
        hasAccess,
        checkRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
