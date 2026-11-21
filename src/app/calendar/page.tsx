"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { ColumnConfig, ScheduleBlock } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, Clock, Lock } from "lucide-react";

export default function CalendarPage() {
  const { activeLab } = useAuth();
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCalendar() {
      setLoading(true);
      try {
        const labId = activeLab?.id || 1;
        const res = await fetch(`/api/calendar?labId=${labId}`);
        if (res.ok) {
          const json = await res.json();
          setBlocks(json);
        }
      } catch (err) {
        console.error("Failed to load calendar blocks:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCalendar();
  }, [activeLab]);

  const columns: ColumnConfig<ScheduleBlock>[] = [
    {
      key: "facility_code",
      header: "Facility",
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className="font-mono text-xs">
          {row.facility_code}
        </Badge>
      ),
    },
    {
      key: "title",
      header: "Test Block Title",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.is_locked === 1 && <Lock className="h-3 w-3 text-amber-500 shrink-0" />}
          <span className="font-semibold text-foreground">{row.title}</span>
        </div>
      ),
    },
    {
      key: "request_no",
      header: "Request No.",
      sortable: true,
      render: (row) => row.request_no || "Maintenance / Special",
    },
    {
      key: "planned_start",
      header: "Planned Start",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {new Date(row.planned_start).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
        </span>
      ),
    },
    {
      key: "planned_end",
      header: "Planned End",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {new Date(row.planned_end).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => (
        <Badge
          variant={row.status === "completed" ? "default" : row.status === "inprogress" ? "destructive" : "secondary"}
          className="text-xs capitalize"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: "technician_name",
      header: "Assigned Tech",
      sortable: true,
      render: (row) => row.technician_name || "—",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Calendar & Planning Timeline"
        description={`Chamber schedule blocks and testing Gantt timeline for ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Master Calendar" }]}
      />

      <DataTable
        data={blocks}
        columns={columns}
        pageSizeOptions={[5, 10, 25, 50]}
        defaultPageSize={10}
        enableExport={true}
        exportFileName={`Calendar_Blocks_${activeLab?.lab_code || "DQA"}`}
        searchPlaceholder="Search blocks by title, chamber, request..."
        isLoading={loading}
        emptyText="No scheduled blocks found for this laboratory."
      />
    </div>
  );
}
