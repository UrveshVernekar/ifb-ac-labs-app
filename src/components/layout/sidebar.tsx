"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import {
  LayoutDashboard,
  Activity,
  ClipboardList,
  CheckSquare,
  Calendar,
  PlayCircle,
  AlertOctagon,
  ShieldCheck,
  PackageCheck,
  FileText,
  TrendingUp,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  moduleKey: string;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, moduleKey: "dashboard" },
  { label: "Live Lab Status", href: "/live", icon: Activity, moduleKey: "live-status" },
  { label: "Test Requests", href: "/requests", icon: ClipboardList, moduleKey: "requests" },
  { label: "Approvals Inbox", href: "/approvals", icon: CheckSquare, moduleKey: "approvals" },
  { label: "Master Calendar", href: "/calendar", icon: Calendar, moduleKey: "calendar" },
  { label: "My Tests", href: "/my-tests", icon: PlayCircle, moduleKey: "my-tests" },
  { label: "NCR Defects", href: "/ncr", icon: AlertOctagon, moduleKey: "ncr" },
  { label: "Initial Inspection", href: "/inspection", icon: ShieldCheck, moduleKey: "inspection" },
  { label: "Shipping Reports", href: "/shipping", icon: PackageCheck, moduleKey: "shipping" },
  { label: "Report Library", href: "/library", icon: FileText, moduleKey: "library" },
  { label: "Model Trends", href: "/trends", icon: TrendingUp, moduleKey: "trends" },
  { label: "Admin & Control", href: "/admin", icon: Settings, moduleKey: "admin" },
];

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { hasAccess } = useAuth();

  const visibleNavItems = NAV_ITEMS.filter((item) => hasAccess(item.moduleKey));

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-card transition-all duration-300 h-full shrink-0 lg:static lg:z-0 ${isCollapsed ? "w-16" : "w-64"
          } ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Sidebar Header / Brand */}
        <div className={`flex h-14 shrink-0 items-center border-b px-3 ${isCollapsed ? "justify-center" : "justify-between"}`}>
          {!isCollapsed ? (
            <>
              <Link href="/" className="flex items-center gap-2 px-1">
                <div className="relative w-20 h-6">
                  <Image
                    src="/images/IFB.png"
                    alt="IFB Logo"
                    fill
                    sizes="80px"
                    className="object-contain dark:brightness-0 dark:invert"
                    priority
                  />
                </div>
                <div className="h-3.5 w-px bg-border mx-0.5" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Labs
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                className="h-8 w-8 text-muted-foreground hover:text-foreground hidden lg:flex ml-auto"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              className="h-13 w-13 flex items-center justify-center rounded-lg hover:bg-muted"
              title="Expand sidebar"
            >
              <div className="relative w-10 h-8">
                <Image
                  src="/images/IFB.png"
                  alt="IFB Logo"
                  fill
                  sizes="32px"
                  className="object-contain dark:brightness-0 dark:invert"
                  priority
                />
              </div>
            </Button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors ${isActive
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  } ${isCollapsed ? "justify-center px-2" : ""}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer Info */}
        {!isCollapsed && (
          <div className="shrink-0 p-3 border-t bg-muted/20 text-[11px] text-muted-foreground text-center">
            <span className="font-semibold text-foreground">IFB IIoT</span> · v1.0.0
          </div>
        )}
      </aside>
    </>
  );
}
