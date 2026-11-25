"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { DataTable } from "@/components/common/data-table/data-table";
import { ColumnConfig, TestRequest, RequestState } from "@/types";
import { Button } from "@/components/ui/button";
import { Plus, Eye } from "lucide-react";
import { RequestDrawer } from "@/components/approvals/approval-drawer";

export default function RequestsPage() {
  const router = useRouter();
  const { activeLab } = useAuth();
  const [requests, setRequests] = useState<TestRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string>("ALL");

  // Drawer Slide-over State
  const [selectedDrawerRequest, setSelectedDrawerRequest] = useState<TestRequest | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const res = await fetch(`/api/requests?labId=${labId}`);
      if (res.ok) {
        const json = await res.json();
        setRequests(json);
      }
    } catch (err) {
      console.error("Failed to load requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [activeLab]);

  // Tab Filtering
  const filteredRequests = useMemo(() => {
    if (selectedState === "ALL") return requests;
    return requests.filter((r) => r.state === selectedState);
  }, [requests, selectedState]);

  const stateTabs: { label: string; value: string; count?: number }[] = [
    { label: "All Requests", value: "ALL", count: requests.length },
    {
      label: "Drafts",
      value: "DRAFT",
      count: requests.filter((r) => r.state === "DRAFT").length,
    },
    {
      label: "Pending",
      value: "PENDING",
      count: requests.filter((r) => r.state === "PENDING").length,
    },
    {
      label: "Approved",
      value: "APPROVED",
      count: requests.filter((r) => r.state === "APPROVED").length,
    },
    {
      label: "In Testing",
      value: "IN_TESTING",
      count: requests.filter((r) => r.state === "IN_TESTING").length,
    },
    {
      label: "Tests Done",
      value: "TESTS_DONE",
      count: requests.filter((r) => r.state === "TESTS_DONE").length,
    },
    {
      label: "Closed",
      value: "CLOSED",
      count: requests.filter((r) => r.state === "CLOSED").length,
    },
  ];

  const columns: ColumnConfig<TestRequest>[] = [
    {
      key: "request_no",
      header: "Request No.",
      sortable: true,
      hideable: false,
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedDrawerRequest(row);
          }}
          className="font-semibold text-primary hover:underline tracking-tight text-left cursor-pointer"
        >
          {row.request_no}
        </button>
      ),
    },
    {
      key: "request_date",
      header: "Requisition Date",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {new Date(row.request_date).toLocaleDateString()}
        </span>
      ),
      exportValue: (row) => new Date(row.request_date).toLocaleDateString(),
    },
    {
      key: "model_name",
      header: "Product Model / Part",
      sortable: true,
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.model_name || row.part_name || "—"}</span>
          {row.model_code && <span className="text-[10px] text-muted-foreground">{row.model_code}</span>}
        </div>
      ),
      exportValue: (row) => row.model_name || row.part_name || "",
    },
    {
      key: "criticality",
      header: "Criticality",
      sortable: true,
      render: (row) => <StatusBadge status={row.criticality} category="criticality" />,
    },
    {
      key: "event_type",
      header: "Event",
      sortable: true,
      render: (row) => <span className="text-muted-foreground">{row.event_type}</span>,
    },
    {
      key: "state",
      header: "Status",
      sortable: true,
      render: (row) => <StatusBadge status={row.state} category="request" />,
    },
    {
      key: "requestor_name",
      header: "Requestor",
      sortable: true,
      render: (row) => (
        <div className="flex flex-col">
          <span>{row.requestor_name}</span>
          <span className="text-[10px] text-muted-foreground">{row.requestor_dept}</span>
        </div>
      ),
      exportValue: (row) => `${row.requestor_name} (${row.requestor_dept})`,
    },
    {
      key: "need_by_date",
      header: "Need-By Date",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {row.need_by_date ? new Date(row.need_by_date).toLocaleDateString() : "—"}
        </span>
      ),
      exportValue: (row) => (row.need_by_date ? new Date(row.need_by_date).toLocaleDateString() : ""),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Test Requisitions"
        description={`Manage and track test requisitions submitted to ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Test Requests" }]}
        actions={
          <Link href="/requests/raise">
            <Button size="sm" className="gap-1.5 text-xs shadow-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Raise Test Request</span>
            </Button>
          </Link>
        }
      />

      {/* State Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b pb-1">
        {stateTabs.map((tab) => {
          const isActive = selectedState === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setSelectedState(tab.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                isActive
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* DataTable with Sorting, Filtering, Dynamic Pagination, Excel Export */}
      <DataTable
        data={filteredRequests}
        columns={columns}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        defaultPageSize={10}
        enableExport={true}
        exportFileName={`Test_Requests_${activeLab?.lab_code || "DQA"}`}
        searchPlaceholder="Search by request no, model, requestor..."
        isLoading={loading}
        emptyText="No test requisitions found in this view."
        onRowClick={(row) => setSelectedDrawerRequest(row)}
      />

      {/* Slide-over Requisition Details Drawer */}
      <RequestDrawer
        request={selectedDrawerRequest}
        isOpen={Boolean(selectedDrawerRequest)}
        onClose={() => setSelectedDrawerRequest(null)}
        onSuccess={() => {
          setSelectedDrawerRequest(null);
          fetchRequests();
        }}
      />
    </div>
  );
}
