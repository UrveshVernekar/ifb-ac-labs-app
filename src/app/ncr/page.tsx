"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { ColumnConfig, NCRRecord } from "@/types";

export default function NCRPage() {
  const { activeLab } = useAuth();
  const [ncrs, setNcrs] = useState<NCRRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchNcrs() {
      setLoading(true);
      try {
        const labId = activeLab?.id || 1;
        const res = await fetch(`/api/ncr?labId=${labId}`);
        if (res.ok) {
          const json = await res.json();
          setNcrs(json);
        }
      } catch (err) {
        console.error("Failed to load NCRs:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchNcrs();
  }, [activeLab]);

  const columns: ColumnConfig<NCRRecord>[] = [
    {
      key: "ncr_no",
      header: "NCR No.",
      sortable: true,
      render: (row) => <span className="font-semibold text-foreground">{row.ncr_no}</span>,
    },
    {
      key: "request_no",
      header: "Request Ref.",
      sortable: true,
      render: (row) => row.request_no || "—",
    },
    {
      key: "model_name",
      header: "Product Model",
      sortable: true,
      render: (row) => row.model_name || "—",
    },
    {
      key: "title",
      header: "Defect Description",
      sortable: true,
      render: (row) => <span className="font-medium text-foreground">{row.title}</span>,
    },
    {
      key: "ncr_source",
      header: "Source",
      sortable: true,
      render: (row) => <span className="text-muted-foreground">{row.ncr_source}</span>,
    },
    {
      key: "severity",
      header: "Severity",
      sortable: true,
      render: (row) => <StatusBadge status={row.severity} category="ncr_severity" />,
    },
    {
      key: "status",
      header: "Resolution Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.status} category="ncr_status" />,
    },
    {
      key: "responsible_person",
      header: "Assignee (CAPA)",
      sortable: true,
      render: (row) => row.responsible_person || "—",
    },
    {
      key: "target_closure_date",
      header: "Target Closure",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {row.target_closure_date ? new Date(row.target_closure_date).toLocaleDateString() : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Non-Conformance Reports (NCR)"
        description={`Quality defect investigations, 5-Why root cause analysis, and CAPA resolution tracking for ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "NCR" }]}
      />

      <DataTable
        data={ncrs}
        columns={columns}
        pageSizeOptions={[5, 10, 25, 50]}
        defaultPageSize={10}
        enableExport={true}
        exportFileName={`NCR_Records_${activeLab?.lab_code || "DQA"}`}
        searchPlaceholder="Search NCRs by number, model, defect, assignee..."
        isLoading={loading}
        emptyText="No non-conformance reports recorded in this laboratory."
      />
    </div>
  );
}
