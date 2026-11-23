"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { ColumnConfig, ScheduleBlock } from "@/types";
import { Button } from "@/components/ui/button";
import { Play, CheckCircle, Clock } from "lucide-react";

export default function MyTestsPage() {
  const { user, effectiveRole, activeLab } = useAuth();
  const [tasks, setTasks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTasks() {
      setLoading(true);
      try {
        const labId = activeLab?.id || 1;
        const res = await fetch(`/api/calendar?labId=${labId}`);
        if (res.ok) {
          const json = await res.json();
          const blocksList: ScheduleBlock[] = Array.isArray(json) ? json : json.blocks || [];
          // Filter tasks assigned to current technician or all if admin/incharge
          const isTech = effectiveRole === "TECH";
          const userTasks = isTech && user?.id
            ? blocksList.filter((b) => b.technician_id === user.id)
            : blocksList;
          setTasks(userTasks);
        }
      } catch (err) {
        console.error("Failed to load technician tasks:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTasks();
  }, [activeLab, user, effectiveRole]);

  const columns: ColumnConfig<ScheduleBlock>[] = [
    {
      key: "facility_code",
      header: "Station",
      sortable: true,
      render: (row) => (
        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-muted">
          {row.facility_code}
        </span>
      ),
    },
    {
      key: "title",
      header: "Test Operation",
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-semibold text-foreground text-xs">{row.title}</span>
          {row.model_code && (
            <span className="block text-[11px] font-mono text-muted-foreground">
              {row.model_code} {row.model_name ? `(${row.model_name})` : ""}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "request_no",
      header: "Request Ref.",
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs">{row.request_no || "—"}</span>
      ),
    },
    {
      key: "planned_start",
      header: "Scheduled Window",
      sortable: true,
      render: (row) => (
        <div className="text-muted-foreground text-xs whitespace-nowrap">
          <div>{new Date(row.planned_start).toLocaleDateString([], { month: "short", day: "numeric" })}</div>
          <div className="font-mono text-[11px]">
            {new Date(row.planned_start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} –{" "}
            {new Date(row.planned_end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      ),
    },
    {
      key: "technician_name",
      header: "Technician",
      sortable: true,
      render: (row) => (
        <span className="text-xs text-foreground font-medium">
          {row.technician_name || "Unassigned"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => {
        let badgeColor = "bg-muted text-muted-foreground";
        if (row.status === "completed") {
          badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
        } else if (row.status === "inprogress") {
          badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
        } else if (row.status === "delayed") {
          badgeColor = "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
        }
        return (
          <span className={`text-[11px] px-2 py-0.5 rounded font-semibold capitalize ${badgeColor}`}>
            {row.status}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Technician Workbench (My Tests)"
        description={`Active test execution queue and station work orders for ${user?.full_name || "Technician"} in ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "My Tests" }]}
      />

      <DataTable
        data={tasks}
        columns={columns}
        pageSizeOptions={[5, 10, 25]}
        defaultPageSize={10}
        enableExport={true}
        exportFileName="Technician_Work_Orders"
        searchPlaceholder="Search assigned work orders..."
        isLoading={loading}
        emptyText="No active test assignments currently queued."
      />
    </div>
  );
}
