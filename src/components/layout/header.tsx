"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { ROLES } from "@/lib/rbac";
import { RoleCode } from "@/types";
import { LabSwitcher } from "./lab-switcher";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Bell,
  Menu,
  User as UserIcon,
  // ShieldAlert,
  ArrowRightLeft,
  LogOut,
  // Building,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
}

export function Header({ onToggleSidebar }: HeaderProps) {
  const { user, actualRole, effectiveRole, isSimulating, canSimulate, setSimulatedRole, clearSimulation, logout } = useAuth();

  const simulationRoles: RoleCode[] = [
    "HOD",
    "INC",
    "RD",
    "TECH",
    "OPR",
    "LOG",
    "REQ",
  ];

  const roleMeta = ROLES[effectiveRole];
  const userName = user?.full_name || "User";
  const userEmail = user?.email || "";
  const userDept = user?.department || "";
  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("") || "U";

  return (
    <header className="shrink-0 flex h-14 items-center justify-between gap-4 border-b bg-card/95 backdrop-blur-sm px-4 sm:px-6 z-30">
      {/* Left: Mobile Toggle & Brand / Lab Switcher */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          className="h-9 w-9 text-muted-foreground lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-1.5 font-bold tracking-tight text-base sm:text-lg">
            {/* <span className="text-red-600 dark:text-red-500 font-black">IFB</span> */}
            <span className="text-foreground">LAB</span>
          </Link>
          {/* <div className="hidden sm:block h-4 w-px bg-border" /> */}
          <LabSwitcher />
        </div>
      </div>

      {/* Right Controls: Theme, Notification Bell, User Menu */}
      <div className="flex items-center gap-2">
        <ThemeToggle />

        {/* Notifications Icon Button */}
        <Button variant="ghost" size="icon" className="h-9 w-9 relative text-muted-foreground hover:text-foreground">
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-600" />
          <span className="sr-only">Notifications</span>
        </Button>

        {/* User Profile & Role Simulation Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 px-2 gap-2 text-xs focus:outline-none">
              <Avatar className="h-7 w-7 border">
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:flex flex-col items-start text-left leading-tight">
                <span className="font-semibold text-foreground text-xs">{userName}</span>
                <span className="text-[10px] text-muted-foreground">{userDept}</span>
              </div>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64 text-xs">
            <DropdownMenuLabel className="font-normal p-3">
              <div className="flex flex-col space-y-1">
                <p className="text-xs font-bold leading-none text-foreground">{userName}</p>
                <p className="text-[11px] leading-none text-muted-foreground">{userEmail}</p>
                <div className="flex items-center gap-1.5 pt-1.5">
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-semibold bg-primary/10 text-primary border-primary/20">
                    {roleMeta.name}
                  </Badge>
                  {isSimulating && (
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                      Simulated
                    </Badge>
                  )}
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {/* SUPER_ADMIN-ONLY ROLE SIMULATION SUBMENU */}
            {canSimulate && (
              <DropdownMenuGroup>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer gap-2 py-2">
                    <ArrowRightLeft className="h-3.5 w-3.5 text-amber-500" />
                    <span>Simulate Role Persona</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-56 text-xs">
                    <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground">
                      Test Available Roles
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {simulationRoles.map((rc) => (
                      <DropdownMenuItem
                        key={rc}
                        onClick={() => setSimulatedRole(rc)}
                        className={`cursor-pointer py-1.5 ${effectiveRole === rc ? "font-bold bg-muted" : ""}`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span>{ROLES[rc].name}</span>
                          <span className="text-[10px] text-muted-foreground">{rc}</span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                {isSimulating && (
                  <DropdownMenuItem
                    onClick={clearSimulation}
                    className="cursor-pointer text-amber-600 dark:text-amber-400 font-semibold py-2"
                  >
                    <LogOut className="h-3.5 w-3.5 mr-2" />
                    <span>Exit Role Simulation</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-muted-foreground text-xs py-2 select-none">
              <UserIcon className="h-3.5 w-3.5 mr-2" />
              <span>Employee Code: {user?.employee_code || "—"}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10 text-xs py-2 font-medium"
            >
              <LogOut className="h-3.5 w-3.5 mr-2" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
