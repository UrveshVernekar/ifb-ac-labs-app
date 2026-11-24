"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { DataTable } from "@/components/common/data-table/data-table";
import { AppDialog, ConfirmDialog } from "@/components/common/dialog/app-dialog";
import { ColumnConfig } from "@/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, Undo2, X, Clock, ShieldCheck } from "lucide-react";
import { ApprovalDrawer } from "@/components/approvals/approval-drawer";

export default function ApprovalsPage() {
  const router = useRouter();
  const { user, effectiveRole, activeLab } = useAuth();
  const { notify } = useNotification();

  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Drawer Slide-over State
  const [drawerApproval, setDrawerApproval] = useState<any | null>(null);

  // Modal Action State
  const [selectedApproval, setSelectedApproval] = useState<any | null>(null);
  const [actionType, setActionType] = useState<"approve" | "return" | "reject" | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const res = await fetch(`/api/approvals?labId=${labId}&role=${effectiveRole}`);
      if (res.ok) {
        const json = await res.json();
        setApprovals(json);
      }
    } catch (err) {
      console.error("Failed to load approvals:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [activeLab, effectiveRole]);

  const handleActionSubmit = async () => {
    if (!selectedApproval || !actionType) return;

    if ((actionType === "return" || actionType === "reject") && !comment.trim()) {
      notify({
        type: "WARNING",
        title: "Remarks Required",
        message: "Please enter a justification comment to proceed.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approval_id: selectedApproval.approval_id,
          approver_id: user?.id || 1,
          decision: actionType === "approve" ? "approved" : actionType === "return" ? "returned" : "rejected",
          comment: comment.trim(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to submit approval evaluation");
      }

      notify({
        type: actionType === "approve" ? "SUCCESS" : actionType === "return" ? "WARNING" : "ERROR",
        title: actionType === "approve" ? "Approved Successfully" : actionType === "return" ? "Request Returned" : "Request Rejected",
        message: `Evaluation recorded for ${selectedApproval.request_no}.`,
      });

      setSelectedApproval(null);
      setActionType(null);
      setComment("");
      fetchApprovals();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Evaluation Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnConfig<any>[] = [
    {
      key: "request_no",
      header: "Request No.",
      sortable: true,
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDrawerApproval(row);
          }}
          className="font-semibold text-primary hover:underline tracking-tight text-left cursor-pointer"
        >
          {row.request_no}
        </button>
      ),
      exportValue: (row) => row.request_no,
    },
    {
      key: "request_date",
      header: "Date",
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
      header: "Product Model",
      sortable: true,
      render: (row) => <span className="font-medium">{row.model_name || "—"}</span>,
      exportValue: (row) => row.model_name || "",
    },
    {
      key: "role_code",
      header: "Approval Role",
      render: (row) => (
        <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-foreground">
          {row.role_code}
        </span>
      ),
      exportValue: (row) => row.role_code,
    },
    {
      key: "criticality",
      header: "Criticality",
      render: (row) => <StatusBadge status={row.criticality} category="criticality" />,
      exportValue: (row) => row.criticality,
    },
    {
      key: "requestor_name",
      header: "Requestor",
      render: (row) => row.requestor_name,
      exportValue: (row) => row.requestor_name,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals Inbox"
        description={`Pending stage-gate reviews and authorization tasks for ${effectiveRole} in ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Approvals" }]}
      />

      <DataTable
        data={approvals}
        columns={columns}
        pageSizeOptions={[5, 10, 25, 50]}
        defaultPageSize={10}
        enableExport={true}
        exportFileName="Pending_Approvals"
        searchPlaceholder="Search approvals by request no, model, requestor..."
        isLoading={loading}
        emptyText="No pending approvals in your inbox. You are completely caught up!"
        onRowClick={(row) => setDrawerApproval(row)}
        actionRenderer={(row) => (
          <div
            className="flex items-center gap-1.5 justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              size="sm"
              variant="default"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedApproval(row);
                setActionType("approve");
              }}
              className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
            >
              <Check className="h-3 w-3" />
              <span>Approve</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedApproval(row);
                setActionType("return");
              }}
              className="h-7 px-2.5 text-xs text-amber-600 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 gap-1"
            >
              <Undo2 className="h-3 w-3" />
              <span>Return</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedApproval(row);
                setActionType("reject");
              }}
              className="h-7 px-2.5 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1"
            >
              <X className="h-3 w-3" />
              <span>Reject</span>
            </Button>
          </div>
        )}
      />

      {/* Confirmation Dialog for Approval */}
      {actionType === "approve" && selectedApproval && (
        <ConfirmDialog
          open={Boolean(selectedApproval)}
          onOpenChange={(open) => !open && setSelectedApproval(null)}
          title={`Approve Requisition: ${selectedApproval.request_no}`}
          message={`Are you sure you want to approve this test request for ${selectedApproval.model_name}? It will advance to the next workflow stage.`}
          confirmLabel="Confirm Approval"
          variant="default"
          isLoading={submitting}
          onConfirm={handleActionSubmit}
        />
      )}

      {/* Remarks Dialog for Return or Reject */}
      {(actionType === "return" || actionType === "reject") && selectedApproval && (
        <AppDialog
          open={Boolean(selectedApproval)}
          onOpenChange={(open) => !open && setSelectedApproval(null)}
          title={`${actionType === "return" ? "Return Request for Revision" : "Reject Requisition"}: ${selectedApproval.request_no}`}
          description="Provide detailed feedback and mandatory remarks for the engineering requestor."
          size="md"
          primaryActionLabel={actionType === "return" ? "Return with Remarks" : "Confirm Rejection"}
          primaryActionVariant={actionType === "return" ? "default" : "destructive"}
          isLoading={submitting}
          onPrimaryAction={handleActionSubmit}
        >
          <div className="space-y-3 pt-2">
            <label className="text-xs font-semibold text-foreground">
              Reviewer Justification Comments <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder={`Enter specific reasons for ${actionType === "return" ? "returning" : "rejecting"} this requisition...`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="text-xs min-h-[90px]"
              autoFocus
            />
          </div>
        </AppDialog>
      )}

      {/* Slide-over Approval Details Drawer */}
      <ApprovalDrawer
        approval={drawerApproval}
        isOpen={Boolean(drawerApproval)}
        onClose={() => setDrawerApproval(null)}
        onSuccess={() => {
          setDrawerApproval(null);
          fetchApprovals();
        }}
      />
    </div>
  );
}
