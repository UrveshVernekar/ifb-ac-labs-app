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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Check, Undo2, X, Clock, ShieldCheck } from "lucide-react";
import { ApprovalDrawer } from "@/components/approvals/approval-drawer";
import { SpecialReviewDialog } from "@/components/special-requests/special-review-dialog";

export default function ApprovalsPage() {
  const router = useRouter();
  const { user, effectiveRole, activeLab } = useAuth();
  const { notify } = useNotification();

  const [approvals, setApprovals] = useState<any[]>([]);
  const [specialApprovals, setSpecialApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("normal");
  const [reviewSpecialId, setReviewSpecialId] = useState<number | null>(null);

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
      const [res, spRes] = await Promise.all([
        fetch(`/api/approvals?labId=${labId}&role=${effectiveRole}`),
        fetch(`/api/special-requests?labId=${labId}`),
      ]);
      if (res.ok) {
        const json = await res.json();
        setApprovals(json);
      }
      if (spRes.ok) {
        const spJson = await spRes.json();
        const pendingForMe = (Array.isArray(spJson) ? spJson : []).filter((s: any) => {
          if (s.state !== "PENDING") return false;
          return (s.approvals || []).some(
            (a: any) =>
              a.decision === "pending" &&
              (effectiveRole === "SUPER_ADMIN" ||
                (a.role_code === effectiveRole &&
                  (a.role_code !== "RD" ||
                    !s.rd_approver_id ||
                    Number(s.rd_approver_id) === Number(user?.id))))
          );
        });
        setSpecialApprovals(pendingForMe);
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="normal" className="text-xs">
            Test requests ({approvals.length})
          </TabsTrigger>
          <TabsTrigger value="special" className="text-xs">
            Special requests ({specialApprovals.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="normal">
          <DataTable
            data={approvals}
            columns={columns}
            pageSizeOptions={[5, 10, 25, 50]}
            defaultPageSize={10}
            enableExport={true}
            exportFileName="Pending_Approvals"
            searchPlaceholder="Search approvals by request no, model, requestor..."
            isLoading={loading}
            emptyText="No pending test request approvals in your inbox. You are completely caught up!"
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
        </TabsContent>

        <TabsContent value="special">
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/40 text-muted-foreground text-left">
                    <th className="py-3 px-4 font-semibold">NO.</th>
                    <th className="py-3 px-4 font-semibold">TYPE</th>
                    <th className="py-3 px-4 font-semibold">LAB / LINE</th>
                    <th className="py-3 px-4 font-semibold">WINDOW</th>
                    <th className="py-3 px-4 font-semibold">URGENCY</th>
                    <th className="py-3 px-4 font-semibold">RAISED BY</th>
                    <th className="py-3 px-4 font-semibold">STATUS</th>
                    <th className="py-3 px-4 text-right font-semibold">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {specialApprovals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-muted-foreground">
                        No pending special request approvals in your inbox.
                      </td>
                    </tr>
                  ) : (
                    specialApprovals.map((s) => (
                      <tr key={s.id} className="hover:bg-muted/20">
                        <td className="py-3 px-4 font-mono font-bold text-primary whitespace-nowrap">
                          {s.special_no}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-semibold text-foreground">{s.request_type}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{s.reason}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(s.approvals || []).map((a: any) => (
                              <span
                                key={a.id}
                                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                  a.decision === "approved"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                }`}
                              >
                                {a.decision === "approved" ? "✓" : "⏳"} {a.role_code === "HOD" ? "QA HOD" : "R&D"}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{s.facility_label || s.facility_name}</td>
                        <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                          {new Date(s.start_time).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}
                          {" – "}
                          {new Date(s.end_time).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={s.urgency === "Normal" ? "secondary" : "destructive"} className="text-[10px]">
                            {s.urgency}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{s.created_by_name || "User"}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]">
                            Pending approval
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Button
                            size="sm"
                            className="h-7 px-3 text-xs cursor-pointer"
                            onClick={() => setReviewSpecialId(s.id)}
                          >
                            Review
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SpecialReviewDialog
        specialId={reviewSpecialId}
        mode="review"
        isOpen={Boolean(reviewSpecialId)}
        onClose={() => setReviewSpecialId(null)}
        onSuccess={fetchApprovals}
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
