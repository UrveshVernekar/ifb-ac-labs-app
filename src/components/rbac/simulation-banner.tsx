"use client";

import React from "react";
import { useAuth } from "@/hooks/use-auth";
import { ROLES } from "@/lib/rbac";
import { RoleCode } from "@/types";
import { AlertTriangle, LogOut, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SimulationBanner() {
  const { isSimulating, simulatedRole, effectiveRole, clearSimulation, setSimulatedRole, user } = useAuth();

  if (!isSimulating || !simulatedRole) return null;

  const simRoleMeta = ROLES[simulatedRole];
  const availableSimulationRoles: RoleCode[] = [
    "HOD",
    "INC",
    "RD",
    "TECH",
    "OPR",
    "LOG",
    "REQ",
  ];

  return (
    <div className="shrink-0 bg-amber-500 text-amber-950 dark:bg-amber-600 dark:text-amber-950 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shadow-md border-b border-amber-600/40 text-xs font-medium z-40 relative">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-950 animate-bounce" />
        <span>
          <strong className="font-bold">SIMULATION ACTIVE:</strong> Operating as{" "}
          <span className="underline decoration-2 font-bold uppercase">{simRoleMeta.name} ({simulatedRole})</span>.{" "}
          <span className="opacity-80 hidden sm:inline">
            Actual Identity: <strong>{user?.full_name || "Super Admin"} ({user?.employee_code || "10010082"} · Super Admin)</strong>.
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Switch to Another Role */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs bg-amber-400 hover:bg-amber-300 border-amber-600/50 text-amber-950 font-semibold gap-1.5 shadow-2xs"
            >
              <ArrowRightLeft className="h-3 w-3" />
              <span>Switch Role</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 text-xs">
            <DropdownMenuLabel className="text-xs">Simulate Persona</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {availableSimulationRoles.map((rc) => (
              <DropdownMenuItem
                key={rc}
                onClick={() => setSimulatedRole(rc)}
                className={`cursor-pointer ${effectiveRole === rc ? "font-bold bg-muted" : ""}`}
              >
                <span>{ROLES[rc].name} ({rc})</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Exit Simulation Button */}
        <Button
          variant="default"
          size="sm"
          onClick={clearSimulation}
          className="h-7 text-xs bg-amber-950 text-amber-100 hover:bg-amber-900 border-none font-semibold gap-1.5 shadow-xs"
        >
          <LogOut className="h-3 w-3" />
          <span>Exit Simulation</span>
        </Button>
      </div>
    </div>
  );
}
