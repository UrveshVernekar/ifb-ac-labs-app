import React from "react";
import { Badge } from "@/components/ui/badge";

export type StatusCategory =
  | "request"
  | "test"
  | "decision"
  | "criticality"
  | "ncr_status"
  | "ncr_severity";

export interface StatusBadgeProps {
  status: string | null | undefined;
  category?: StatusCategory;
  className?: string;
}

export function StatusBadge({ status, category = "request", className = "" }: StatusBadgeProps) {
  if (!status) return <span className="text-muted-foreground text-xs">—</span>;

  let label = status;
  let variantClass = "bg-muted text-muted-foreground border-transparent";

  // 1. Request Lifecycle State
  if (category === "request") {
    switch (status) {
      case "DRAFT":
        label = "Draft";
        variantClass = "bg-slate-100 text-slate-800 dark:bg-slate-800/60 dark:text-slate-300 border-slate-300 dark:border-slate-700";
        break;
      case "PENDING":
        label = "Pending Approval";
        variantClass = "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-800";
        break;
      case "APPROVED":
        label = "Approved";
        variantClass = "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
        break;
      case "RECEIVED":
        label = "Received · Ready";
        variantClass = "bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 border-sky-300 dark:border-sky-800";
        break;
      case "SCHEDULED":
        label = "Scheduled";
        variantClass = "bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800";
        break;
      case "IN_TESTING":
        label = "In Testing";
        variantClass = "bg-purple-50 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300 border-purple-300 dark:border-purple-800 animate-pulse";
        break;
      case "TESTS_DONE":
        label = "Tests Done";
        variantClass = "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300 border-teal-300 dark:border-teal-800";
        break;
      case "REPORT_PENDING":
        label = "Report Pending";
        variantClass = "bg-cyan-50 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800";
        break;
      case "CLOSED":
        label = "Closed";
        variantClass = "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700";
        break;
      case "RETURNED":
        label = "Returned";
        variantClass = "bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 border-orange-300 dark:border-orange-800";
        break;
      case "REJECTED":
        label = "Rejected";
        variantClass = "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border-rose-300 dark:border-rose-800";
        break;
      default:
        label = status;
    }
  }

  // 2. Decision Verdicts (OK / NG)
  else if (category === "decision") {
    if (status === "OK") {
      label = "OK";
      variantClass = "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-bold";
    } else if (status === "NG") {
      label = "NG (Defect)";
      variantClass = "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold";
    }
  }

  // 3. Criticality Levels
  else if (category === "criticality") {
    switch (status) {
      case "Low":
        variantClass = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
        break;
      case "Medium":
        variantClass = "bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300";
        break;
      case "High":
        variantClass = "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300";
        break;
      case "Urgent":
        variantClass = "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 font-bold";
        break;
    }
  }

  // 4. NCR Status & Severity
  else if (category === "ncr_status") {
    switch (status) {
      case "Open":
        variantClass = "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border-rose-300";
        break;
      case "Action in progress":
        variantClass = "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300";
        break;
      case "Under review":
        variantClass = "bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300 border-sky-300";
        break;
      case "Closed":
        variantClass = "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300";
        break;
    }
  } else if (category === "ncr_severity") {
    switch (status) {
      case "Minor":
        variantClass = "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
        break;
      case "Major":
        variantClass = "bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 font-semibold";
        break;
      case "Critical":
        variantClass = "bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 font-bold border-rose-400";
        break;
    }
  }

  return (
    <Badge
      variant="outline"
      className={`text-[11px] px-2 py-0.5 font-medium whitespace-nowrap rounded-md ${variantClass} ${className}`}
    >
      {label}
    </Badge>
  );
}
