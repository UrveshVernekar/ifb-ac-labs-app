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
  const { user, activeLab } = useAuth();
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
          // Filter tasks assigned to current technician or planned
          setTasks(json);
        }
      } catch (err) {
        console.error("Failed to load technician tasks:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTasks();
  }, [activeLab]);

  const columns: ColumnConfig<ScheduleBlock>[] = [
    {
      key: "facility_code",
      header: "Station",
      render: (row) => <span className="font-mono font-bold text-xs">{row.facility_code}</span>,
    },
    {
      key: "title",
      header: "Test Operation",
      sortable: true,
      render: (row) => <span className="font-semibold text-foreground">{row.title}</span>,
    },
    {
      key: "request_no",
      header: "Request Ref.",
      sortable: true,
      render: (row) => row.request_no || "—",
    },
    {
      key: "planned_start",
      header: "Scheduled Window",
      render: (row) => (
        <span className="text-muted-foreground text-xs whitespace-nowrap">
          {new Date(row.planned_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{" "}
          {new Date(row.planned_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => (
        <span className="text-xs capitalize font-semibold">
          {row.status}
        </span>
      ),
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
