"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import {
  LayoutDashboard,
  Activity,
  ClipboardList,
  Wrench,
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
  // ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  moduleKey: string;
  badge?: string;
  badgeKey?: "approvals" | "ncr";
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Surveillance",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard, moduleKey: "dashboard" },
      { label: "Live Lab Status", href: "/live", icon: Activity, moduleKey: "live-status" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Test Requests", href: "/requests", icon: ClipboardList, moduleKey: "requests" },
      { label: "Special Requests", href: "/special-request", icon: Wrench, moduleKey: "special-request" },
      { label: "Approvals Inbox", href: "/approvals", icon: CheckSquare, moduleKey: "approvals", badgeKey: "approvals" },
      { label: "Master Calendar", href: "/calendar", icon: Calendar, moduleKey: "calendar" },
      { label: "My Tests", href: "/my-tests", icon: PlayCircle, moduleKey: "my-tests" },
    ],
  },
  // {
  //   title: "Quality Assurance",
  //   items: [
  //     { label: "NCR Defects", href: "/ncr", icon: AlertOctagon, moduleKey: "ncr", badgeKey: "ncr" },
  //     { label: "Initial Inspection", href: "/inspection", icon: ShieldCheck, moduleKey: "inspection" },
  //     { label: "Shipping Reports", href: "/shipping", icon: PackageCheck, moduleKey: "shipping" },
  //   ],
  // },
  {
    title: "Records & Control",
    items: [
      // { label: "Report Library", href: "/library", icon: FileText, moduleKey: "library" },
      // { label: "Model Trends", href: "/trends", icon: TrendingUp, moduleKey: "trends" },
      { label: "Admin & Control", href: "/admin", icon: Settings, moduleKey: "admin" },
    ],
  },
];

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const { hasAccess, activeLab, effectiveRole } = useAuth();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [badgeCounts, setBadgeCounts] = useState<{ approvals?: number; ncr?: number }>({
    approvals: 1,
    ncr: 3,
  });

  useEffect(() => {
    let isMounted = true;
    async function loadBadgeCounts() {
      try {
        const labId = activeLab?.id || 1;
        const [apprRes, ncrRes] = await Promise.all([
          fetch(`/api/approvals?labId=${labId}&role=${effectiveRole}`),
          fetch(`/api/ncr?labId=${labId}`),
        ]);

        let apprCount: number | undefined;
        let ncrCount: number | undefined;

        if (apprRes.ok) {
          const apprData = await apprRes.json();
          if (Array.isArray(apprData)) {
            apprCount = apprData.length;
          }
        }

        if (ncrRes.ok) {
          const ncrData = await ncrRes.json();
          if (Array.isArray(ncrData)) {
            ncrCount = ncrData.filter((item: any) => item.status !== "Closed").length;
          }
        }

        if (isMounted) {
          setBadgeCounts({
            approvals: apprCount,
            ncr: ncrCount,
          });
        }
      } catch {
        // Fallback gracefully without breaking UI
      }
    }

    loadBadgeCounts();
    return () => {
      isMounted = false;
    };
  }, [pathname, activeLab, effectiveRole]);

  const toggleSection = (sectionTitle: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle],
    }));
  };

  const isSectionExpanded = (section: NavSection) => {
    // If explicitly marked as closed
    if (collapsedSections[section.title] === true) {
      // Auto-expand if the user is currently on an active route inside this section
      const hasActiveRoute = section.items.some((item) =>
        item.href === "/"
          ? pathname === "/"
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      );
      if (hasActiveRoute) return true;
      return false;
    }
    // Default open
    return true;
  };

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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/90 dark:border-border bg-slate-50/90 dark:bg-card/95 backdrop-blur-md transition-all duration-300 h-full shrink-0 shadow-[1px_0_5px_rgba(0,0,0,0.02)] lg:static lg:z-0 ${isCollapsed ? "w-16" : "w-64"
          } ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Sidebar Header / Brand */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-slate-200/80 dark:border-border px-3 bg-slate-100/60 dark:bg-card ${isCollapsed ? "justify-center" : "justify-between"
            }`}
        >
          {!isCollapsed ? (
            <>
              <Link href="/" className="flex items-center gap-2 px-1 group">
                <div className="relative w-20 h-6 transition-transform group-hover:scale-105">
                  <Image
                    src="/images/IFB.png"
                    alt="IFB Logo"
                    fill
                    sizes="80px"
                    className="object-contain dark:brightness-0 dark:invert"
                    priority
                  />
                </div>
                <div className="h-3.5 w-px bg-slate-300 dark:bg-border mx-0.5" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-muted-foreground">
                  Labs
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-muted-foreground dark:hover:text-foreground hidden lg:flex ml-auto"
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
              className="h-10 w-10 p-1 flex items-center justify-center rounded-lg hover:bg-slate-200/60 dark:hover:bg-muted"
              title="Expand sidebar"
            >
              <div className="relative w-9 h-7">
                <Image
                  src="/images/IFB.png"
                  alt="IFB Logo"
                  fill
                  sizes="36px"
                  className="object-contain dark:brightness-0 dark:invert"
                  priority
                />
              </div>
            </Button>
          )}
        </div>

        {/* Navigation Links with Categorized Sections */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-3 space-y-4">
          {NAV_SECTIONS.map((section, sIdx) => {
            // Filter section items user has access to
            const visibleItems = section.items.filter((item) => hasAccess(item.moduleKey));
            if (visibleItems.length === 0) return null;
            const isExpanded = isSectionExpanded(section);

            return (
              <div key={section.title} className="space-y-1">
                {/* Collapsible Section Header */}
                {!isCollapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.title)}
                    className="w-full flex items-center justify-between px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-muted-foreground/70 hover:text-slate-700 dark:hover:text-muted-foreground transition-colors group select-none cursor-pointer"
                    title={isExpanded ? `Collapse ${section.title}` : `Expand ${section.title}`}
                  >
                    <span>{section.title}</span>
                    <ChevronDown
                      className={`h-3 w-3 text-slate-400 group-hover:text-slate-600 dark:text-muted-foreground/60 transition-transform duration-200 ${isExpanded ? "rotate-0" : "-rotate-90"
                        }`}
                    />
                  </button>
                ) : (
                  sIdx > 0 && (
                    <div className="border-t border-slate-200/80 dark:border-border/50 my-2 mx-1.5" />
                  )
                )}

                {/* Section Items */}
                <div
                  className={`space-y-0.5 overflow-hidden transition-all duration-200 ease-in-out ${!isCollapsed && !isExpanded
                    ? "max-h-0 opacity-0 pointer-events-none"
                    : "max-h-96 opacity-100"
                    }`}
                >
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const badgeValue = item.badgeKey
                      ? badgeCounts[item.badgeKey] && badgeCounts[item.badgeKey]! > 0
                        ? String(badgeCounts[item.badgeKey])
                        : undefined
                      : item.badge;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`group relative flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${isActive
                          ? "bg-red-50/90 text-red-950 font-semibold border-l-[3px] border-red-600 shadow-2xs dark:bg-red-950/40 dark:text-red-200 dark:border-red-500"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 dark:text-muted-foreground dark:hover:text-foreground dark:hover:bg-muted/60"
                          } ${isCollapsed ? "justify-center px-2 py-2.5" : ""}`}
                        title={isCollapsed ? item.label : undefined}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${isActive
                            ? "text-red-600 dark:text-red-400"
                            : "text-slate-500 group-hover:text-slate-900 dark:text-muted-foreground dark:group-hover:text-foreground"
                            }`}
                        />

                        {!isCollapsed && (
                          <span className="truncate flex-1">{item.label}</span>
                        )}

                        {/* Notification / Attention Badge */}
                        {!isCollapsed && badgeValue && !isActive && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-600 text-white shadow-2xs shrink-0">
                            {badgeValue}
                          </span>
                        )}

                        {/* Active End-Dot indicator */}
                        {isActive && !isCollapsed && (
                          <div className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 shrink-0 ml-auto" />
                        )}

                        {/* Collapsed dot indicator for items with badge */}
                        {isCollapsed && badgeValue && !isActive && (
                          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-600 ring-2 ring-background" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer Info */}
        {!isCollapsed && (
          <div className="shrink-0 p-3 border-t border-slate-200/80 dark:border-border bg-slate-100/50 dark:bg-muted/10 text-[11px] text-muted-foreground flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-foreground text-[11px]">DQA Lab Online</span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground opacity-80">v1.0.0</span>
          </div>
        )}
      </aside>
    </>
  );
}
