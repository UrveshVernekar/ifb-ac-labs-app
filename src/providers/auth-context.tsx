"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { RoleCode, User, Lab } from "@/types";
import { ROLES, canSimulate, hasModuleAccess, hasRole } from "@/lib/rbac";

export interface AuthContextType {
  user: User | null;
  actualRole: RoleCode;
  simulatedRole: RoleCode | null;
  effectiveRole: RoleCode;
  isSimulating: boolean;
  canSimulate: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeLab: Lab | null;
  currentLab: Lab;
  availableLabs: Lab[];
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  setSimulatedRole: (role: RoleCode | null) => void;
  clearSimulation: () => void;
  setActiveLab: (lab: Lab) => void;
  hasAccess: (moduleKey: string) => boolean;
  checkRole: (roles: RoleCode[]) => boolean;
}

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
  const [user, setUser] = useState<User | null>(null);
  const [actualRole, setActualRole] = useState<RoleCode>("REQ");
  const [simulatedRole, setSimulatedRoleState] = useState<RoleCode | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeLab, setActiveLab] = useState<Lab | null>(DEFAULT_LAB);
  const [availableLabs, setAvailableLabs] = useState<Lab[]>([DEFAULT_LAB]);

  // Initial Auth Check against /api/auth/me
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            setUser(data.user);
            setActualRole(data.user.role_code || "REQ");
            setIsAuthenticated(true);
          } else {
            setUser(null);
            setIsAuthenticated(false);
          }
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch {
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    }

    checkAuth();
  }, []);

  // Load available labs from API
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

  // Login handler
  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || "Login failed" };
      }

      setUser(data.user);
      setActualRole(data.user.role_code || "REQ");
      setIsAuthenticated(true);
      setSimulatedRoleState(null);

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Network error. Please try again." };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setSimulatedRoleState(null);
      window.location.href = "/login";
    }
  };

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

  const hasAccess = useCallback((moduleKey: string) => {
    return hasModuleAccess(effectiveRole, moduleKey);
  }, [effectiveRole]);

  const checkRole = useCallback((roles: RoleCode[]) => {
    return hasRole(effectiveRole, roles);
  }, [effectiveRole]);

  return (
    <AuthContext.Provider
      value={{
        user,
        actualRole,
        simulatedRole,
        effectiveRole,
        isSimulating,
        canSimulate: canSimulate(actualRole),
        isAuthenticated,
        isLoading,
        activeLab,
        currentLab: activeLab || DEFAULT_LAB,
        availableLabs,
        login,
        logout,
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
