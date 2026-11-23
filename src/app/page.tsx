"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { SectionHeader } from "@/components/common/layout/section-header";
import { StatsCard } from "@/components/common/layout/stats-card";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { DataTable } from "@/components/common/data-table/data-table";
import { ColumnConfig } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Clock,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  PlayCircle,
  Plus,
  ArrowRight,
  Activity,
  Layers,
  FileCheck,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, effectiveRole, activeLab } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    facilities: any[];
    stats: any;
    ncrStats: any;
    recentRequests: any[];
  }>({
    facilities: [],
    stats: {},
    ncrStats: {},
    recentRequests: [],
  });

  useEffect(() => {
    async function fetchDashboard() {
      setLoading(true);
      try {
        const labId = activeLab?.id || 1;
        const res = await fetch(`/api/dashboard?labId=${labId}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to load dashboard:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, [activeLab]);

  const requestColumns: ColumnConfig<any>[] = [
    {
      key: "request_no",
      header: "Request No.",
      sortable: true,
      render: (row) => (
        <Link
          href={`/requests/${row.id}`}
          className="font-semibold text-primary hover:underline tracking-tight"
          onClick={(e) => e.stopPropagation()}
        >
          {row.request_no}
        </Link>
      ),
    },
    {
      key: "request_date",
      header: "Date",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground">
          {new Date(row.request_date).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "model_name",
      header: "Model / Subject",
      sortable: true,
      render: (row) => row.model_name || "—",
    },
    {
      key: "criticality",
      header: "Criticality",
      render: (row) => (
        <StatusBadge status={row.criticality} category="criticality" />
      ),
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
      render: (row) => row.requestor_name,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <PageHeader
        title={`Welcome, ${user?.full_name || "User"}`}
        description={`Operating in ${activeLab?.lab_name || "DQA Lab"} (${activeLab?.lab_code}) · Division: ${activeLab?.division || "AC"}`}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/requests/raise">
              <Button size="sm" className="gap-1.5 text-xs shadow-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Raise Test Request</span>
              </Button>
            </Link>
            <Link href="/calendar">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5" />
                <span>Master Calendar</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Pending Approvals"
          value={data.stats.pending_approvals ?? 0}
          subtitle="Awaiting HOD / RD sign-off"
          icon={Clock}
          color="amber"
        />
        <StatsCard
          title="Running Now"
          value={data.stats.in_testing ?? 0}
          subtitle="Tests actively running in chambers"
          icon={PlayCircle}
          color="emerald"
        />
        <StatsCard
          title="Scheduled Tasks"
          value={data.stats.scheduled ?? 0}
          subtitle="Allocated on calendar slots"
          icon={Calendar}
          color="sky"
        />
        <StatsCard
          title="Open NCRs"
          value={data.ncrStats.open_ncrs ?? 0}
          subtitle={
            data.ncrStats.critical_ncrs > 0
              ? `${data.ncrStats.critical_ncrs} Critical`
              : "Quality defect actions"
          }
          icon={AlertTriangle}
          color={data.ncrStats.open_ncrs > 0 ? "rose" : "default"}
        />
      </div>

      {/* Live Chamber / Facility Status Widget */}
      <div className="space-y-3">
        <SectionHeader
          title="Chambers & Test Stations (Live Status)"
          description="Real-time execution status across all testing facilities in this laboratory"
          actions={
            <Link href="/live">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary hover:text-primary">
                <span>View Full Monitor</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.facilities.map((fac, idx) => {
            const isRunning = fac.block_status === "inprogress";
            return (
              <Card
                key={`fac-${fac.facility_id}-${fac.block_id ?? idx}`}
                className={`border shadow-2xs transition-all ${
                  isRunning
                    ? "border-emerald-500/40 bg-emerald-50/20 dark:bg-emerald-950/10"
                    : "border-border"
                }`}
              >
                <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                      <span>{fac.facility_name}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        ({fac.facility_code})
                      </span>
                    </CardTitle>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isRunning
                        ? "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isRunning ? "bg-emerald-500 animate-ping" : "bg-muted-foreground"
                      }`}
                    />
                    {isRunning ? "Running" : "Idle / Available"}
                  </span>
                </CardHeader>

                <CardContent className="p-4 pt-2 text-xs space-y-2">
                  {isRunning ? (
                    <>
                      <div>
                        <span className="text-muted-foreground">Test:</span>{" "}
                        <span className="font-semibold text-foreground">{fac.test_name}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Model:</span>{" "}
                        <span className="font-medium text-foreground">{fac.model_name || "—"}</span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground pt-1">
                        <span>Tech: {fac.technician_name || "—"}</span>
                        <span>Elapsed: {fac.elapsed_minutes || 0} min</span>
                      </div>
                      {fac.total_delay_minutes > 0 && (
                        <div className="text-rose-600 dark:text-rose-400 font-semibold text-[11px]">
                          Delayed: +{fac.total_delay_minutes} min logged
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground italic py-2">
                      No active test execution currently running on this station.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Recent Requisitions Table */}
      <div className="space-y-3">
        <SectionHeader
          title="Recent Test Requisitions"
          description="Latest test requests submitted to this laboratory"
          actions={
            <Link href="/requests">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary hover:text-primary">
                <span>View All Requests</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          }
        />

        <DataTable
          data={data.recentRequests}
          columns={requestColumns}
          pageSizeOptions={[5, 10, 20]}
          defaultPageSize={5}
          enableExport={true}
          exportFileName="Recent_Requests"
          searchPlaceholder="Search recent requisitions..."
          isLoading={loading}
          emptyText="No test requisitions recorded yet. Click 'Raise Test Request' to create one."
          onRowClick={(row) => router.push(`/requests/${row.id}`)}
        />
      </div>
    </div>
  );
}
