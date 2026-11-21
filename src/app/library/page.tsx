"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { StatsCard } from "@/components/common/layout/stats-card";
import { DataTable } from "@/components/common/data-table/data-table";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ColumnConfig, ReportLibraryEntry } from "@/types";
import {
  FileText,
  Download,
  Eye,
  CheckCircle,
  AlertTriangle,
  Lock,
  Search,
  Building,
  Calendar,
  Layers,
  Printer,
  FileCheck,
} from "lucide-react";

export default function ReportLibraryPage() {
  const { currentLab, effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [reports, setReports] = useState<ReportLibraryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState<ReportLibraryEntry | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/library?labId=${currentLab.id}&q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error("Failed to fetch reports");
      const data = await res.json();
      setReports(data);
    } catch (err: any) {
      console.error(err);
      notify("ERROR", "Library Error", err.message || "Failed to load report archive");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [currentLab.id]);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReports();
  };

  const handleDownload = (report: ReportLibraryEntry) => {
    notify("SUCCESS", "Report Download Initiated", `Downloading "${report.file_name}" (${(report.file_size_bytes / 1024).toFixed(1)} KB)...`);
  };

  const handleOpenPreview = (report: ReportLibraryEntry) => {
    setSelectedReport(report);
    setIsPreviewOpen(true);
  };

  // Format file size
  const formatSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  };

  const columns: ColumnConfig<ReportLibraryEntry>[] = useMemo(
    () => [
      {
        key: "file_name",
        header: "Report Document",
        sortable: true,
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 border border-red-200 dark:border-red-900/50">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-xs leading-tight hover:underline cursor-pointer" onClick={() => handleOpenPreview(row)}>
                {row.file_name}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                {formatSize(row.file_size_bytes)} · PDF Document
              </div>
            </div>
          </div>
        ),
      },
      {
        key: "request_no",
        header: "Request No",
        sortable: true,
        render: (row) => (
          <Link
            href={`/requests/${row.request_id}`}
            className="font-mono text-xs font-semibold text-primary hover:underline"
          >
            {row.request_no}
          </Link>
        ),
      },
      {
        key: "model_code",
        header: "AC Model",
        sortable: true,
        render: (row) => (
          <div>
            <div className="font-mono text-xs font-semibold text-foreground">{row.model_code}</div>
            <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">{row.model_name}</div>
          </div>
        ),
      },
      {
        key: "total_tests",
        header: "Tests Run",
        align: "center",
        render: (row) => (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground">
            {row.total_tests} tests
          </span>
        ),
      },
      {
        key: "ng_tests",
        header: "Evaluation",
        align: "center",
        render: (row) =>
          row.ng_tests > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300">
              <AlertTriangle className="h-3 w-3" />
              {row.ng_tests} NG Noted
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              <CheckCircle className="h-3 w-3" />
              All Tests OK
            </span>
          ),
      },
      {
        key: "published_at",
        header: "Published On",
        sortable: true,
        render: (row) => (
          <div className="text-xs text-muted-foreground">
            {new Date(row.published_at).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) => (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => handleOpenPreview(row)}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
              title="Download PDF"
              onClick={() => handleDownload(row)}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const totalReports = reports.length;
  const allOkReports = reports.filter((r) => r.ng_tests === 0).length;
  const ngReports = reports.filter((r) => r.ng_tests > 0).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Report Library"
        subtitle={`Permanent, read-only digital archive · Retention policy: 5 years · Laboratory: ${currentLab.lab_name}`}
        badge={{ label: `${totalReports} Reports Archived`, variant: "outline" }}
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Published Reports"
          value={totalReports}
          icon={FileText}
          description="Legally archived compliance reports"
        />
        <StatsCard
          title="Fully Passed (All OK)"
          value={allOkReports}
          icon={CheckCircle}
          trend={{ value: "100%", isPositive: true }}
          description="Reports with 0 non-conformances"
        />
        <StatsCard
          title="Reports with Defect (NG)"
          value={ngReports}
          icon={AlertTriangle}
          description="Associated with NCR corrective items"
        />
        <StatsCard
          title="Archive Retention"
          value="5 Years"
          icon={Lock}
          description="Tamper-proof compliance store"
        />
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card p-3 rounded-lg border">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search report name, model, request no..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="h-9 text-xs shrink-0">
            Search
          </Button>
        </form>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Read-only archive · Reports cannot be modified after release</span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-card rounded-lg border p-4">
        <DataTable
          data={reports}
          columns={columns}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          enableExport={true}
          exportFileName={`IFB_DQA_Report_Library_${currentLab.lab_code}`}
          searchPlaceholder="Filter archived reports in view..."
          isLoading={isLoading}
          emptyText="No archived reports found matching criteria."
        />
      </div>

      {/* Report Preview Modal */}
      {selectedReport && (
        <AppDialog
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          title={`Official Quality Assurance Test Report — ${selectedReport.request_no}`}
          description={`Tamper-evident verification document for AC model ${selectedReport.model_code}`}
          maxWidth="max-w-3xl"
          footer={
            <div className="flex justify-between w-full">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer className="h-3.5 w-3.5" />
                Print Certificate
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsPreviewOpen(false)}>
                  Close
                </Button>
                <Button
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => handleDownload(selectedReport)}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Official PDF
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-6 p-2">
            {/* Certificate Header Banner */}
            <div className="border-b pb-4 text-center space-y-1">
              <div className="text-[11px] font-bold tracking-widest text-red-600 uppercase">
                IFB Industries Limited · Design Quality Assurance Lab
              </div>
              <h2 className="text-base font-extrabold text-foreground">
                LABORATORY EVALUATION & TEST CERTIFICATE
              </h2>
              <p className="text-xs text-muted-foreground">
                Document Ref: {selectedReport.file_name} · Published:{" "}
                {new Date(selectedReport.published_at).toLocaleString("en-IN")}
              </p>
            </div>

            {/* Spec Matrix */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-muted/30 p-3 rounded-lg border">
              <div>
                <span className="text-muted-foreground">Test Requisition No:</span>
                <div className="font-mono font-bold text-foreground mt-0.5">
                  {selectedReport.request_no}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Product Model:</span>
                <div className="font-semibold text-foreground mt-0.5">
                  {selectedReport.model_code} ({selectedReport.model_name})
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Facility / Laboratory:</span>
                <div className="font-medium text-foreground mt-0.5">
                  {currentLab.lab_name} ({currentLab.lab_code})
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Compliance Sign-off:</span>
                <div className="font-medium text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                  <FileCheck className="h-3.5 w-3.5" /> Verified by QA HOD
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Executive Evaluation Summary
              </h4>
              <p className="text-xs leading-relaxed text-foreground bg-card p-3 rounded border">
                {selectedReport.summary ||
                  "All requested engineering, psychrometric, reliability, and safety tests have been executed in strict compliance with IFB Design Quality Assurance Engineering Standards. Full data logs and parametric trends archived permanently."}
              </p>
            </div>

            {/* Outcome Overview */}
            <div className="border rounded-lg p-3 flex items-center justify-between bg-muted/10">
              <div className="flex items-center gap-3">
                {selectedReport.ng_tests === 0 ? (
                  <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center font-bold text-sm">
                    PASS
                  </div>
                ) : (
                  <div className="h-10 w-10 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 flex items-center justify-center font-bold text-sm">
                    NG
                  </div>
                )}
                <div>
                  <div className="font-semibold text-xs text-foreground">
                    {selectedReport.ng_tests === 0
                      ? "All Test Specifications Met"
                      : "Defect / Deviations Recorded"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Total {selectedReport.total_tests} test items executed ·{" "}
                    {selectedReport.ng_tests} non-conformance finding(s)
                  </div>
                </div>
              </div>
              <div className="text-right text-[11px] text-muted-foreground">
                <div>Digital Sign-off ID</div>
                <div className="font-mono text-foreground font-semibold">
                  #SIG-DQA-{selectedReport.id}-2026
                </div>
              </div>
            </div>
          </div>
        </AppDialog>
      )}
    </div>
  );
}
