"use client";

import React, { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AppDialog, ConfirmDialog } from "@/components/common/dialog/app-dialog";
import { RequestAttachmentsList } from "@/components/requests/request-attachments-list";
import {
  X,
  ArrowRight,
  Check,
  Undo2,
  Clock,
  ShieldCheck,
  Calendar,
  AlertCircle,
  FileText,
  ExternalLink,
  Edit3,
  Send,
} from "lucide-react";

export interface ApprovalDrawerProps {
  approval?: any | null;
  request?: any | null;
  requestId?: number | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatMinutes(mins?: number) {
  if (!mins || mins <= 0) return "0 min";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h} h ${m} min`;
  if (h > 0) return `${h} h`;
  return `${m} min`;
}

export function ApprovalDrawer({
  approval,
  request,
  requestId: directRequestId,
  isOpen,
  onClose,
  onSuccess,
}: ApprovalDrawerProps) {
  const router = useRouter();
  const { user, effectiveRole } = useAuth();
  const { notify } = useNotification();

  // Portal mount state
  const [mounted, setMounted] = useState(false);
  // Animation active state
  const [animateIn, setAnimateIn] = useState(false);
  // DOM presence state
  const [isRendered, setIsRendered] = useState(false);

  const [details, setDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionType, setActionType] = useState<"approve" | "return" | "reject" | null>(null);

  // Compute effective request ID
  const effectiveRequestId =
    directRequestId ||
    approval?.request_id ||
    approval?.id ||
    request?.id ||
    request?.request_id;

  // Mount check for SSR / Portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle slide animation lifecycle
  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      // Delay applying translate-x-0 by 25ms so browser paints translate-x-full first, triggering smooth slide-in transition
      const timer = setTimeout(() => {
        setAnimateIn(true);
      }, 25);
      return () => clearTimeout(timer);
    } else {
      setAnimateIn(false);
      // Keep DOM element until slide-out transition completes (300ms)
      const timer = setTimeout(() => {
        setIsRendered(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Fetch full requisition details when drawer opens
  useEffect(() => {
    if (!effectiveRequestId || !isOpen) {
      setDetails(null);
      setComment("");
      return;
    }

    let isSubscribed = true;
    async function fetchReq() {
      setLoading(true);
      try {
        const res = await fetch(`/api/requests/${effectiveRequestId}`);
        if (res.ok) {
          const json = await res.json();
          if (isSubscribed) setDetails(json);
        }
      } catch (err) {
        console.error("Failed to load request details for drawer:", err);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    }

    fetchReq();
    return () => {
      isSubscribed = false;
    };
  }, [effectiveRequestId, isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !submitting && !actionType) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, actionType, onClose]);

  // Deduplicate items by ID
  const uniqueItems = useMemo(() => {
    if (!details?.items || !Array.isArray(details.items)) return [];
    const seen = new Set();
    return details.items.filter((item: any) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [details?.items]);

  // Compute total duration of tests
  const totalLabMinutes = useMemo(() => {
    return uniqueItems.reduce((acc: number, item: any) => {
      const run = Number(item.run_minutes) || 0;
      const prep =
        (Number(item.install_minutes) || 0) +
        (Number(item.condition_minutes) || 0) +
        (Number(item.buffer_minutes) || 0);
      return acc + run + prep;
    }, 0);
  }, [uniqueItems]);

  // Determine if there is a pending approval record and if user can evaluate it
  const currentReqState = details?.state || request?.state;
  const isApprovableState = !currentReqState || ["PENDING", "REAPPROVAL", "REPORT_PENDING"].includes(currentReqState);

  const pendingApproval = useMemo(() => {
    if (!isApprovableState) return null;
    if (approval && (approval.approval_id || approval.decision === "pending")) {
      return approval;
    }
    const pendingList = (details?.approvals || []).filter((a: any) => a.decision === "pending");
    if (pendingList.length === 0) return null;
    const myPending = pendingList.find((a: any) =>
      a.role_code === "RD"
        ? Number(a.approver_id) === Number(user?.id)
        : effectiveRole === "SUPER_ADMIN" || effectiveRole === a.role_code
    );
    return myPending || pendingList[0];
  }, [isApprovableState, approval, details?.approvals, user?.id, effectiveRole]);

  const effectiveRequestorId = details?.requestor_id ?? request?.requestor_id;
  const canEditDraftOrReturned = Boolean(
    (currentReqState === "DRAFT" || currentReqState === "RETURNED") &&
    (effectiveRole === "SUPER_ADMIN" ||
      (effectiveRequestorId && Number(effectiveRequestorId) === Number(user?.id)))
  );

  const canApprove = Boolean(
    isApprovableState &&
    pendingApproval &&
    (pendingApproval.role_code === "RD"
      ? Number(pendingApproval.approver_id) === Number(user?.id)
      : effectiveRole === "SUPER_ADMIN" || effectiveRole === pendingApproval.role_code)
  );

  const handleDecision = async (decision: "approved" | "returned" | "rejected") => {
    const approvalId = pendingApproval?.approval_id || pendingApproval?.id;
    if (!approvalId) return;

    if ((decision === "returned" || decision === "rejected") && !comment.trim()) {
      notify({
        type: "WARNING",
        title: "Remarks Required",
        message: "Please enter a comment justifying the return/rejection.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approval_id: approvalId,
          approver_id: user?.id || 1,
          decision,
          comment: comment.trim(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to record approval decision");
      }

      notify({
        type: decision === "approved" ? "SUCCESS" : decision === "returned" ? "WARNING" : "ERROR",
        title:
          decision === "approved"
            ? "Approved Successfully"
            : decision === "returned"
              ? "Request Returned"
              : "Request Rejected",
        message: `Evaluation recorded for ${requestNo}.`,
      });

      setActionType(null);
      setComment("");
      onClose();
      onSuccess?.();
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

  const handleSubmitDraft = async () => {
    if (!effectiveRequestId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/requests/${effectiveRequestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_draft",
          userId: user?.id || 1,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to submit draft requisition");
      }
      notify({
        type: "SUCCESS",
        title: "Requisition Submitted",
        message: `Draft ${requestNo} has been officially submitted and routed for stage-gate approvals.`,
      });
      onClose();
      onSuccess?.();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Submission Failed",
        message: err.message || "Failed to submit draft",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted || !isRendered) return null;

  const requestNo =
    approval?.request_no ||
    request?.request_no ||
    details?.request_no ||
    `REQ #${effectiveRequestId}`;
  const stage = approval?.approval_stage || details?.approval_stage || "request";
  const roleCode = pendingApproval?.role_code || approval?.role_code || "HOD";
  const criticality =
    approval?.criticality ||
    request?.criticality ||
    details?.criticality ||
    "Medium";
  const state = details?.state || request?.state || (pendingApproval ? "PENDING" : "APPROVED");
  console.log("STATE", state);

  const drawerContent = (
    <>
      {/* Full-Viewport Backdrop - Reduced subtle blur intensity */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[100] bg-black/30 dark:bg-black/50 backdrop-blur-[3px] transition-opacity duration-300 ease-in-out ${animateIn ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel - Slides smoothly from right to left */}
      <aside
        className={`fixed inset-y-0 right-0 z-[101] w-full sm:max-w-xl md:max-w-2xl bg-card border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-out will-change-transform ${animateIn ? "translate-x-0" : "translate-x-full"
          }`}
        role="dialog"
        aria-modal="true"
        aria-label={`Requisition Details for ${requestNo}`}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between p-5 border-b border-border bg-muted/20 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {canApprove
                ? stage === "report"
                  ? "Report Approval"
                  : "Test Request Approval"
                : "Requisition Overview"}
            </div>
            <h2 className="text-xl font-bold font-mono tracking-tight text-foreground mt-0.5">
              {requestNo}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg -mr-1"
            title="Close drawer"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Drawer Body - Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status Chips & Open Full Request Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              {state === "DRAFT" ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                  Draft
                </span>
              ) : pendingApproval ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                  Pending approval — {roleCode}
                </span>
              ) : state === "REJECTED" ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400" />
                  {state}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-red-400" />
                  {state}
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${criticality === "High"
                  ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                  : criticality === "Medium"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                  }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${criticality === "High"
                    ? "bg-red-600"
                    : criticality === "Medium"
                      ? "bg-amber-600"
                      : "bg-slate-500"
                    }`}
                />
                {criticality}
              </span>
            </div>

            <Link
              href={`/requests/${effectiveRequestId}`}
              onClick={onClose}
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>Open full request</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Key-Value Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs bg-muted/30 p-3.5 rounded-lg border border-border/50">
            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Product Model</span>
              <span className="font-semibold text-foreground">
                {details?.model_code ? `${details.model_code} · ` : ""}
                {details?.model_name || approval?.model_name || request?.model_name || "—"}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Requestor</span>
              <span className="font-semibold text-foreground">
                {details?.requestor_name || approval?.requestor_name || request?.requestor_name || "—"}{" "}
                <span className="text-muted-foreground font-normal">
                  ({details?.requestor_dept || request?.requestor_dept || "Engineering"})
                </span>
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Test Event</span>
              <span className="font-medium text-foreground">
                {details?.event_type === "Others"
                  ? details?.event_other || "Others"
                  : details?.event_type || request?.event_type || "PV / PP (Pilot)"}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Need By Date</span>
              <span className="font-medium text-foreground">
                {details?.need_by_date || request?.need_by_date
                  ? new Date(details?.need_by_date || request?.need_by_date).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                  : "—"}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Design Changes</span>
              <span className="text-foreground">
                {details?.change_desc || details?.changes || "—"}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px] font-medium">Purpose</span>
              <span className="text-foreground">
                {details?.purpose || request?.purpose || "Design validation & compliance"}
              </span>
            </div>
          </div>

          {/* Tests List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Tests ({uniqueItems.length}) · {formatMinutes(totalLabMinutes)} total lab time
              </h3>
            </div>

            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border text-[11px]">
                  <tr>
                    <th className="py-2 px-3">TEST</th>
                    <th className="py-2 px-3 text-right">DURATION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loading && !details ? (
                    <tr>
                      <td colSpan={2} className="py-4 text-center text-muted-foreground">
                        Loading test parameters...
                      </td>
                    </tr>
                  ) : uniqueItems.length > 0 ? (
                    uniqueItems.map((t: any) => {
                      const runM = Number(t.run_minutes) || 0;
                      const prepM =
                        (Number(t.install_minutes) || 0) +
                        (Number(t.condition_minutes) || 0) +
                        (Number(t.buffer_minutes) || 0);

                      return (
                        <tr key={t.id} className="hover:bg-muted/20">
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-foreground">{t.test_name}</span>
                              {t.decision && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${t.decision === "OK"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                    }`}
                                >
                                  {t.decision}
                                </span>
                              )}
                            </div>
                            {t.test_category && (
                              <div className="text-[10px] text-muted-foreground">
                                {t.test_category}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[11px] whitespace-nowrap">
                            <span className="font-medium text-foreground">{formatMinutes(runM)}</span>{" "}
                            <span className="text-muted-foreground">(+{formatMinutes(prepM)})</span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={2} className="py-3 text-center text-muted-foreground">
                        No individual test items specified.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Attachments */}
          {Array.isArray(details?.attachments) && details.attachments.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Attachments ({details.attachments.length})
              </h3>
              <RequestAttachmentsList
                requestId={Number(effectiveRequestId)}
                attachments={details.attachments}
                compact={true}
              />
            </div>
          )}

          {/* Approval Trail */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Approval Trail
            </h3>

            <div className="border border-border/80 rounded-lg p-3 bg-muted/20 space-y-2.5">
              {details?.timeline && details.timeline.length > 0 ? (
                details.timeline
                  .filter((e: any) =>
                    /Approv|Return|Reject|Submit|created|received/i.test(e.action)
                  )
                  .map((evt: any, idx: number) => {
                    const isApproved = /Approved/i.test(evt.action);
                    const isRejected = /Reject|Return/i.test(evt.action);

                    return (
                      <div key={idx} className="flex items-start gap-2 text-xs">
                        <span
                          className={`h-2 w-2 rounded-full mt-1 shrink-0 ${isApproved
                            ? "bg-emerald-500"
                            : isRejected
                              ? "bg-rose-500"
                              : "bg-blue-500"
                            }`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-foreground">{evt.action}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {evt.user_name} ·{" "}
                            {evt.created_at
                              ? new Date(evt.created_at).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                              : "—"}
                          </div>
                          {evt.comment && (
                            <div className="text-[11px] bg-background/80 p-1.5 rounded mt-1 border border-border/60 text-muted-foreground">
                              {evt.comment}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
              ) : (
                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>
                    {pendingApproval
                      ? `Requisition awaiting ${roleCode} review`
                      : "Workflow initiated"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Justification Comment Box - Only shown if user can evaluate */}
          {canApprove && (
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Reviewer Feedback Comments</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  (mandatory to return / reject)
                </span>
              </label>
              <Textarea
                rows={3}
                placeholder="Add justification remarks or testing instructions…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="text-xs min-h-[75px]"
              />
            </div>
          )}
        </div>

        {/* Drawer Footer - Sticky Action Controls */}
        <div className="p-4 border-t border-border bg-background/95 backdrop-blur-xs flex items-center justify-between gap-2 shrink-0">
          {canApprove ? (
            <>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setActionType("reject")}
                  className="h-8 px-3 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setActionType("return")}
                  className="h-8 px-3 text-xs text-amber-700 border-amber-300 dark:border-amber-800 hover:bg-amber-100/60 dark:hover:bg-amber-950/60 gap-1 cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Return to Requestor</span>
                </Button>
              </div>

              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={() => setActionType("approve")}
                className="h-8 px-4 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 shadow-xs cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve Requisition</span>
              </Button>
            </>
          ) : canEditDraftOrReturned ? (
            <>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="text-xs h-8 cursor-pointer"
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    router.push(`/requests/raise?draftId=${effectiveRequestId}`);
                  }}
                  className="h-8 px-3 text-xs text-blue-600 border-blue-300 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 gap-1.5 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{state === "RETURNED" ? "Edit & Resubmit" : "Edit Draft"}</span>
                </Button>
              </div>

              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={handleSubmitDraft}
                className="h-8 px-4 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-1.5 shadow-xs cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{state === "RETURNED" ? "Resubmit Requisition" : "Submit Requisition"}</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                className="text-xs h-8 cursor-pointer"
              >
                Close
              </Button>

              <Link href={`/requests/${effectiveRequestId}`} onClick={onClose}>
                <Button
                  type="button"
                  size="sm"
                  className="text-xs h-8 gap-1.5 font-medium cursor-pointer"
                >
                  <span>Open Full Requisition</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </>
          )}
        </div>
      </aside>

      {/* Confirmation Dialog for Direct Approval */}
      <ConfirmDialog
        open={actionType === "approve"}
        onOpenChange={(open) => !open && setActionType(null)}
        onClose={() => setActionType(null)}
        title={`Approve Requisition: ${requestNo}`}
        message={`Are you sure you want to approve this test request for ${details?.model_name || approval?.model_name
          }? It will advance to the next workflow stage.`}
        confirmText="Confirm Approval"
        variant="default"
        isLoading={submitting}
        onConfirm={() => handleDecision("approved")}
      />

      {/* Justification Dialog for Return or Reject */}
      {(actionType === "return" || actionType === "reject") && (
        <AppDialog
          open={Boolean(actionType)}
          onClose={() => setActionType(null)}
          title={`${actionType === "return" ? "Return Request for Revision" : "Reject Requisition"
            }: ${requestNo}`}
          description="Provide detailed feedback and mandatory remarks for the engineering requestor."
          size="md"
          primaryActionLabel={actionType === "return" ? "Return with Remarks" : "Confirm Rejection"}
          primaryActionVariant={actionType === "return" ? "default" : "destructive"}
          isLoading={submitting}
          onPrimaryAction={() => handleDecision(actionType === "return" ? "returned" : "rejected")}
        >
          <div className="space-y-3 pt-2">
            <label className="text-xs font-semibold text-foreground">
              Reviewer Justification Comments <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder={`Enter specific reasons for ${actionType === "return" ? "returning" : "rejecting"
                } this requisition...`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="text-xs min-h-[90px]"
              autoFocus
            />
          </div>
        </AppDialog>
      )}
    </>
  );

  return createPortal(drawerContent, document.body);
}

// Export aliases
export { ApprovalDrawer as RequestDrawer };
