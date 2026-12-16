"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { StatusBadge } from "@/components/common/layout/status-badge";
import { AppDialog, ConfirmDialog } from "@/components/common/dialog/app-dialog";
import { RequestAttachmentsList } from "@/components/requests/request-attachments-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RequestDetail } from "@/types";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileText,
  Inbox,
  Lock,
  Package,
  PlayCircle,
  Printer,
  ShieldAlert,
  Sparkles,
  User,
  XCircle,
  AlertOctagon,
  Check,
  X,
  Undo2,
  CalendarPlus,
  Play,
  Plus,
  Edit3,
  Send,
  Mail,
  Trash2,
} from "lucide-react";
import { AllotTestsDialog } from "@/components/requests/allot-tests-dialog";
import { AddEditTestsDialog } from "@/components/requests/add-edit-tests-dialog";
import { EditRequestDialog } from "@/components/requests/edit-request-dialog";

const WORKFLOW_STEPS = [
  "Draft",
  "Submitted",
  "Approved",
  "Received",
  "Scheduled",
  "In Testing",
  "Tests Done",
  "Report Pending",
  "Closed",
];

const STATE_STEP_MAP: Record<string, number> = {
  DRAFT: 0,
  PENDING: 1,
  REAPPROVAL: 1,
  APPROVED: 2,
  RECEIVED: 3,
  SCHEDULED: 4,
  IN_TESTING: 5,
  TESTS_DONE: 6,
  REPORT_PENDING: 7,
  CLOSED: 8,
  REJECTED: 1,
  RETURNED: 1,
};

export default function RequestDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const { user, effectiveRole, currentLab } = useAuth();
  const { notify } = useNotification();

  const [requestData, setRequestData] = useState<RequestDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog states
  const [isReceiveDialogOpen, setIsReceiveDialogOpen] = useState(false);
  const [isForceCloseDialogOpen, setIsForceCloseDialogOpen] = useState(false);
  const [forceCloseReason, setForceCloseReason] = useState("");
  const [decisionItem, setDecisionItem] = useState<{ id: number; decision: "OK" | "NG"; testName: string } | null>(null);
  const [decisionComment, setDecisionComment] = useState("");
  const [isActionSubmitting, setIsActionSubmitting] = useState(false);

  // New Dialog states for Add/Edit, Allot, and Edit
  const [isAllotDialogOpen, setIsAllotDialogOpen] = useState(false);
  const [isAddTestsDialogOpen, setIsAddTestsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // Stage-Gate Approval state
  const [approvalActionType, setApprovalActionType] = useState<"approve" | "return" | "reject" | null>(null);
  const [approvalComment, setApprovalComment] = useState("");
  const [isApprovalSubmitting, setIsApprovalSubmitting] = useState(false);

  // Advance Request (AR) Machine Details & Notification state
  const [isArDetailsOpen, setIsArDetailsOpen] = useState(false);
  const [arModelNo, setArModelNo] = useState("");
  const [arModelName, setArModelName] = useState("");
  const [arProductMake, setArProductMake] = useState("IFB");
  const [arReservationNo, setArReservationNo] = useState("");
  const [arReservationDate, setArReservationDate] = useState("");
  const [arSerials, setArSerials] = useState<Array<{ idu: string; odu: string }>>([{ idu: "", odu: "" }]);
  const [isArSubmitting, setIsArSubmitting] = useState(false);
  const [isNotifySending, setIsNotifySending] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingRequest, setIsDeletingRequest] = useState(false);

  const fetchRequest = async () => {
    if (!id || id === "undefined" || isNaN(Number(id))) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(`/api/requests/${id}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to load request details");
      }
      const data = await res.json();
      setRequestData(data);
    } catch (err: any) {
      console.error(err);
      notify("ERROR", "Request Error", err.message || "Failed to load request");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const openArDetailsModal = () => {
    const reqAny = requestData as any;
    const count = Math.max(1, Number(reqAny?.sample_count) || 1);
    setArModelNo(reqAny?.model_code || "");
    setArModelName(reqAny?.model_name || "");
    setArProductMake(reqAny?.product_make || "IFB");
    setArReservationNo(reqAny?.reservation_no || "");
    setArReservationDate(
      reqAny?.reservation_date ? String(reqAny.reservation_date).split("T")[0] : ""
    );
    const idus = (reqAny?.serials || []).filter((s: any) => s.unit_type === "IDU");
    const odus = (reqAny?.serials || []).filter((s: any) => s.unit_type === "ODU");
    setArSerials(
      Array.from({ length: count }, (_, idx) => ({
        idu: idus[idx]?.serial_no || "",
        odu: odus[idx]?.serial_no || "",
      }))
    );
    setIsArDetailsOpen(true);
  };

  const handleNotifyArRequestor = async () => {
    if (!requestData?.id) return;
    setIsNotifySending(true);
    try {
      const res = await fetch(`/api/requests/${requestData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "notify_ar_details", userId: user?.id || 1 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send notification");
      notify(
        json.emailSent ? "SUCCESS" : "WARNING",
        json.emailSent ? "Requestor Notified" : "Email Delivery Failed",
        json.message || "Notification processed."
      );
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Notification Failed", err.message);
    } finally {
      setIsNotifySending(false);
    }
  };

  const handleCompleteArDetails = async () => {
    if (!requestData?.id) return;
    if (!arModelNo.trim() || !arModelName.trim() || !arReservationNo.trim() || !arReservationDate) {
      notify("WARNING", "Missing Fields", "Model No., Model Name, Reservation No., and Reservation Date are required.");
      return;
    }
    const missingPair = arSerials.findIndex((p) => !p.idu.trim() || !p.odu.trim());
    if (missingPair !== -1) {
      notify("WARNING", "Serial Numbers Required", `Enter both IDU and ODU serial numbers for Sample #${missingPair + 1}.`);
      return;
    }

    setIsArSubmitting(true);
    try {
      const serialsPayload: Array<{ unit_type: "IDU" | "ODU"; serial_no: string }> = [];
      arSerials.forEach((p) => {
        serialsPayload.push({ unit_type: "IDU", serial_no: p.idu.trim() });
        serialsPayload.push({ unit_type: "ODU", serial_no: p.odu.trim() });
      });

      const res = await fetch(`/api/requests/${requestData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_ar_details",
          userId: user?.id || 1,
          model_no: arModelNo.trim(),
          model_name: arModelName.trim(),
          product_make: arProductMake.trim() || "IFB",
          reservation_no: arReservationNo.trim(),
          reservation_date: arReservationDate,
          serials: serialsPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save machine details");
      notify("SUCCESS", "Details Saved", json.message || "Machine & reservation details saved.");
      setIsArDetailsOpen(false);
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Save Failed", err.message);
    } finally {
      setIsArSubmitting(false);
    }
  };

  const handleSuperAdminDelete = async () => {
    if (!requestData?.id) return;
    setIsDeletingRequest(true);
    try {
      const res = await fetch(`/api/requests/${requestData.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete test request");
      notify("SUCCESS", "Test Request Deleted", json.message || "Request permanently deleted.");
      setIsDeleteConfirmOpen(false);
      router.push("/requests");
    } catch (err: any) {
      notify("ERROR", "Delete Failed", err.message);
    } finally {
      setIsDeletingRequest(false);
    }
  };

  const currentStep = requestData ? STATE_STEP_MAP[requestData.state] ?? 0 : 0;
  const isIncharge = effectiveRole === "INC" || effectiveRole === "SUPER_ADMIN";
  const isHod = effectiveRole === "HOD" || effectiveRole === "SUPER_ADMIN";

  // Deduplicate items by ID to guarantee unique keys across rendering cycles
  const uniqueItems = React.useMemo(() => {
    if (!requestData?.items || !Array.isArray(requestData.items)) return [];
    const seen = new Set();
    return requestData.items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [requestData?.items]);

  const unscheduledCount = uniqueItems.filter((item) => item.status === "unscheduled").length;

  const isApprovableState = ["PENDING", "REAPPROVAL", "REPORT_PENDING"].includes(requestData?.state || "");
  const pendingApproval = (() => {
    if (!isApprovableState) return undefined;
    const pendingList = (requestData?.approvals || []).filter((a: any) => a.decision === "pending");
    if (pendingList.length === 0) return undefined;
    return (
      pendingList.find((a: any) =>
        a.role_code === "RD"
          ? Number(a.approver_id) === Number(user?.id)
          : effectiveRole === "SUPER_ADMIN" || effectiveRole === a.role_code
      ) || pendingList[0]
    );
  })();
  const canApprove = Boolean(
    isApprovableState &&
      pendingApproval &&
      (pendingApproval.role_code === "RD"
        ? Number((pendingApproval as any).approver_id) === Number(user?.id)
        : effectiveRole === "SUPER_ADMIN" || effectiveRole === pendingApproval?.role_code)
  );
  const canEditDraftOrReturned = Boolean(
    requestData &&
      ["DRAFT", "RETURNED"].includes(requestData.state) &&
      (effectiveRole === "SUPER_ADMIN" || Number(requestData.requestor_id) === Number(user?.id))
  );

  const handleApprovalSubmit = async () => {
    if (!pendingApproval || !approvalActionType) return;
    if ((approvalActionType === "return" || approvalActionType === "reject") && !approvalComment.trim()) {
      notify("WARNING", "Remarks Required", "Please enter a justification comment to proceed.");
      return;
    }

    setIsApprovalSubmitting(true);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approval_id: pendingApproval.id,
          approver_id: user?.id || 1,
          decision:
            approvalActionType === "approve"
              ? "approved"
              : approvalActionType === "return"
                ? "returned"
                : "rejected",
          comment: approvalComment.trim(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to submit approval evaluation");
      }

      notify(
        approvalActionType === "approve" ? "SUCCESS" : approvalActionType === "return" ? "WARNING" : "ERROR",
        approvalActionType === "approve"
          ? "Approved Successfully"
          : approvalActionType === "return"
            ? "Request Returned"
            : "Request Rejected",
        `Evaluation recorded for ${requestData?.request_no}.`
      );

      setApprovalActionType(null);
      setApprovalComment("");
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Evaluation Failed", err.message || "An unexpected error occurred");
    } finally {
      setIsApprovalSubmitting(false);
    }
  };

  // Handle Official Draft Submission
  const handleSubmitDraft = async () => {
    try {
      setIsActionSubmitting(true);
      const res = await fetch(`/api/requests/${id}`, {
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
      notify("SUCCESS", "Requisition Submitted", "Requisition officially submitted and routed for stage-gate approvals.");
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Submission Failed", err.message || "Failed to submit draft");
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Handle Incharge Receive Sample
  const handleReceiveSample = async () => {
    try {
      setIsActionSubmitting(true);
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "receive",
          userId: user?.id || 1,
          comment: "Sample physically received and verified against serial tags at DQA storage",
        }),
      });
      if (!res.ok) throw new Error("Failed to receive request");
      notify("SUCCESS", "Sample Received", "Request state updated to RECEIVED.");
      setIsReceiveDialogOpen(false);
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Action Failed", err.message);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Handle Official OK / NG Decision by Incharge
  const handleRecordDecision = async () => {
    if (!decisionItem) return;
    try {
      setIsActionSubmitting(true);
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decide",
          userId: user?.id || 1,
          itemId: decisionItem.id,
          decision: decisionItem.decision,
          comment: decisionComment,
        }),
      });
      if (!res.ok) throw new Error("Failed to record decision");
      notify("SUCCESS", "Decision Recorded", `Official test outcome set to ${decisionItem.decision}`);
      setDecisionItem(null);
      setDecisionComment("");
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Decision Failed", err.message);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  // Handle Force Close
  const handleForceClose = async () => {
    if (!forceCloseReason.trim()) {
      notify("WARNING", "Reason Required", "Please specify the administrative justification");
      return;
    }
    try {
      setIsActionSubmitting(true);
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "force_close",
          userId: user?.id || 1,
          reason: forceCloseReason,
        }),
      });
      if (!res.ok) throw new Error("Failed to force close");
      notify("SUCCESS", "Request Force Closed", "Request marked as CLOSED with override note.");
      setIsForceCloseDialogOpen(false);
      await fetchRequest();
    } catch (err: any) {
      notify("ERROR", "Action Failed", err.message);
    } finally {
      setIsActionSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center text-muted-foreground text-xs">
        Loading test request details...
      </div>
    );
  }

  if (!requestData) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-base font-bold text-foreground">Request Not Found</h2>
        <p className="text-xs text-muted-foreground">The requested requisition ID does not exist in the database.</p>
        <Button variant="outline" size="sm" onClick={() => router.push("/requests")}>
          Back to Requisitions
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border rounded-lg p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => router.push("/requests")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-lg font-bold font-mono text-foreground">{requestData.request_no}</h1>
            <StatusBadge status={requestData.state} />
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${requestData.criticality === "High"
                ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                : requestData.criticality === "Medium"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : "bg-muted text-muted-foreground"
                }`}
            >
              {requestData.criticality} Criticality
            </span>
          </div>
          <div className="text-xs text-muted-foreground pl-10">
            {requestData.model_code} · {requestData.model_name} · Raised by{" "}
            <span className="font-medium text-foreground">{requestData.requestor_name}</span> (
            {requestData.requestor_dept}) on{" "}
            {new Date(requestData.request_date).toLocaleDateString("en-IN")}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {requestData.state === "DRAFT" && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs text-blue-600 border-blue-300 hover:bg-blue-50 dark:border-blue-800 dark:hover:bg-blue-950/40 cursor-pointer"
                onClick={() => router.push(`/requests/raise?draftId=${requestData.id}`)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Draft</span>
              </Button>
              <Button
                size="sm"
                className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer shadow-xs"
                disabled={isActionSubmitting}
                onClick={handleSubmitDraft}
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit Requisition</span>
              </Button>
            </>
          )}

          {canApprove && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="gap-1 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                onClick={() => setApprovalActionType("reject")}
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1 text-xs text-amber-600 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                onClick={() => setApprovalActionType("return")}
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Return</span>
              </Button>
              <Button
                size="sm"
                className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs"
                onClick={() => setApprovalActionType("approve")}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve</span>
              </Button>
            </>
          )}

          {isIncharge && requestData.state === "APPROVED" && (
            <Button
              size="sm"
              className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              onClick={() => setIsReceiveDialogOpen(true)}
            >
              <Inbox className="h-3.5 w-3.5" />
              Receive Sample
            </Button>
          )}

          {/* Add / edit tests button (matches Screenshot 1) */}
          {isIncharge && ["RECEIVED", "SCHEDULED", "IN_TESTING"].includes(requestData.state) && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs border-muted-foreground/30 hover:bg-muted font-medium cursor-pointer"
              onClick={() => setIsAddTestsDialogOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add / Edit Tests</span>
            </Button>
          )}

          {/* Allot tests (N) 3-step modal button (matches Screenshot 1 & 2) */}
          {isIncharge &&
            unscheduledCount > 0 &&
            (["RECEIVED", "SCHEDULED", "IN_TESTING", "TESTS_DONE"].includes(requestData.state) ||
              (Number((requestData as any).is_advance_request) === 1 && requestData.state === "APPROVED")) && (
              <Button
                size="sm"
                className="gap-1.5 text-xs bg-[#0e7490] hover:bg-[#0e7490]/90 text-white font-semibold cursor-pointer shadow-xs"
                onClick={() => setIsAllotDialogOpen(true)}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Allot Tests ({unscheduledCount})</span>
              </Button>
            )}

          {["SCHEDULED", "IN_TESTING"].includes(requestData.state) && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/5 cursor-pointer"
              onClick={() => router.push("/my-tests")}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Execute in My Tests</span>
            </Button>
          )}

          {isIncharge && ["RECEIVED", "SCHEDULED", "IN_TESTING"].includes(requestData.state) && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs cursor-pointer"
              onClick={() => router.push("/calendar")}
            >
              <Calendar className="h-3.5 w-3.5" />
              Master Schedule
            </Button>
          )}

          {isIncharge && !["CLOSED", "DRAFT", "REJECTED"].includes(requestData.state) && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
              onClick={() => setIsForceCloseDialogOpen(true)}
            >
              <X className="h-3.5 w-3.5" />
              <span>Force Close</span>
            </Button>
          )}

          {isIncharge && !["CLOSED", "REJECTED"].includes(requestData.state) && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              onClick={() => setIsEditDialogOpen(true)}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
          )}

          {effectiveRole === "SUPER_ADMIN" && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              onClick={() => setIsDeleteConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Request</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            onClick={() => window.print()}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Hard Copy</span>
          </Button>
        </div>
      </div>

      {/* Draft Requisition Banner */}
      {/* Draft / Returned Action Banner */}
      {canEditDraftOrReturned && requestData && (
        <div
          className={`${
            requestData.state === "RETURNED"
              ? "bg-amber-50/90 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/60"
              : "bg-blue-50/90 dark:bg-blue-950/30 border-blue-200/90 dark:border-blue-800/60"
          } border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                requestData.state === "RETURNED"
                  ? "bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300"
                  : "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3
                className={`text-xs font-bold uppercase tracking-wider ${
                  requestData.state === "RETURNED"
                    ? "text-amber-950 dark:text-amber-200"
                    : "text-blue-950 dark:text-blue-200"
                }`}
              >
                {requestData.state === "RETURNED"
                  ? "Requisition Returned for Revision"
                  : "This Requisition is Saved as a Draft"}
              </h3>
              <p
                className={`text-xs mt-0.5 ${
                  requestData.state === "RETURNED"
                    ? "text-amber-800/90 dark:text-amber-300/80"
                    : "text-blue-800/90 dark:text-blue-300/80"
                }`}
              >
                {requestData.state === "RETURNED"
                  ? "Review the approver remarks below, edit the requisition details, and resubmit for approval."
                  : "This requisition has not been officially submitted yet. Stage-gate approvals (HOD, R&D, Logistics) and lab scheduling will begin once you submit it."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/40 cursor-pointer gap-1"
              onClick={() => router.push(`/requests/raise?draftId=${requestData.id}`)}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{requestData.state === "RETURNED" ? "Edit & Resubmit" : "Edit Draft"}</span>
            </Button>
            <Button
              size="sm"
              className="h-8 px-3.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-xs gap-1.5 cursor-pointer"
              disabled={isActionSubmitting}
              onClick={handleSubmitDraft}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{requestData.state === "RETURNED" ? "Resubmit Requisition" : "Submit Requisition"}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Advance Request (AR) Machine Details Banner */}
      {requestData &&
        Number((requestData as any).is_advance_request) === 1 &&
        Number((requestData as any).ar_details_completed) === 0 && (
          <div className="bg-indigo-50/90 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 rounded-lg p-4 space-y-3 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center shrink-0 text-indigo-700 dark:text-indigo-300 mt-0.5">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wider">
                      Advance Request — Machine &amp; Reservation Details Pending
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        Number((requestData as any).ar_notification_count || 0) > 0
                          ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800"
                      }`}
                    >
                      {Number((requestData as any).ar_notification_count || 0) > 0
                        ? `Notified ${(requestData as any).ar_notification_count}×`
                        : "Not yet notified"}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-800/90 dark:text-indigo-300/80 mt-0.5">
                    Model, machine serial numbers, and reservation details have not been entered yet. Once entered, Logistics Approval will be added automatically.
                    {(requestData as any).ar_notify_method === "auto"
                      ? ` Auto-reminder: ${(requestData as any).ar_notify_days || 3} days before schedule.`
                      : " Reminder mode: Manual by Lab Incharge."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {isIncharge && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isNotifySending}
                    onClick={handleNotifyArRequestor}
                    className="h-8 px-3 text-xs border-indigo-300 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:text-indigo-300 gap-1.5 cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>
                      {isNotifySending
                        ? "Sending..."
                        : Number((requestData as any).ar_notification_count || 0) > 0
                          ? `Resend Notification (Sent ${(requestData as any).ar_notification_count}×)`
                          : "Notify Requestor for Machine Details"}
                    </span>
                  </Button>
                )}
                {(effectiveRole === "SUPER_ADMIN" ||
                  Number(requestData.requestor_id) === Number(user?.id)) && (
                  <Button
                    size="sm"
                    onClick={openArDetailsModal}
                    className="h-8 px-3.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-medium gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Enter Machine &amp; Reservation Details</span>
                  </Button>
                )}
              </div>
            </div>

            {Array.isArray((requestData as any).ar_notifications) &&
              (requestData as any).ar_notifications.length > 0 && (
                <div className="border-t border-indigo-200/70 dark:border-indigo-800/50 pt-2.5 text-[11px]">
                  <div className="font-semibold text-indigo-900 dark:text-indigo-200 mb-1.5">
                    Notification History ({(requestData as any).ar_notifications.length})
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {(requestData as any).ar_notifications.map((n: any) => (
                      <div
                        key={n.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white/70 dark:bg-background/50 rounded px-2.5 py-1 border border-indigo-100 dark:border-indigo-900/50"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-muted-foreground">
                            {new Date(n.sent_at).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}
                          </span>
                          <span className="uppercase font-semibold text-indigo-700 dark:text-indigo-300">
                            {n.notify_type}
                          </span>
                          <span className="text-muted-foreground">
                            by {n.sent_by_name || (n.notify_type === "auto" ? "Auto Scheduler" : "Lab Incharge")}
                          </span>
                        </div>
                        <span
                          className={`font-medium ${
                            Number(n.email_sent) === 1 ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {Number(n.email_sent) === 1
                            ? `Email sent to ${n.recipient_email || "requestor"}`
                            : `Email failed (${n.error_message || "error"})`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}

      {/* Pending Stage-Gate Review Action Banner */}
      {canApprove && pendingApproval && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/60 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-300 mt-0.5">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider">
                Stage-Gate Authorization Required ({pendingApproval.role_code})
              </h3>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/80 mt-0.5">
                This requisition is awaiting your review and authorization. Review the scope, test durations, and samples below, then record your decision directly.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setApprovalActionType("reject")}
              className="h-8 px-3 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reject</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setApprovalActionType("return")}
              className="h-8 px-3 text-xs text-amber-700 border-amber-300 dark:border-amber-800 hover:bg-amber-100/60 dark:hover:bg-amber-950/60 gap-1"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Return</span>
            </Button>
            <Button
              size="sm"
              onClick={() => setApprovalActionType("approve")}
              className="h-8 px-3.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs gap-1.5"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Approve Requisition</span>
            </Button>
          </div>
        </div>
      )}

      {/* Stepper Progress Bar */}
      <div className="bg-card border rounded-lg p-4 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[700px]">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isCompleted = idx < currentStep || requestData.state === "CLOSED";
            const isCurrent = idx === currentStep && requestData.state !== "CLOSED";

            return (
              <div key={step} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center">
                  <div
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isCompleted
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                        : "bg-muted text-muted-foreground"
                      }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] mt-1.5 font-medium whitespace-nowrap ${isCurrent
                      ? "text-primary font-bold"
                      : isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground"
                      }`}
                  >
                    {step}
                  </span>
                </div>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 mx-2 ${idx < currentStep ? "bg-emerald-600" : "bg-muted"
                      }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="tests" className="space-y-4">
        <TabsList className="bg-card border">
          <TabsTrigger value="tests" className="text-xs">
            Tests ({uniqueItems.length})
          </TabsTrigger>
          <TabsTrigger value="details" className="text-xs">
            Requisition Details
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-xs">
            Timeline & Audits ({requestData.timeline.length})
          </TabsTrigger>
          <TabsTrigger value="approvals" className="text-xs">
            Approvals Trail ({requestData.approvals.length})
          </TabsTrigger>
          <TabsTrigger value="ncrs" className="text-xs">
            NCR Defect Reports ({requestData.ncrs.length})
          </TabsTrigger>
          {requestData.report && (
            <TabsTrigger value="report" className="text-xs">
              Published Report
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Tests */}
        <TabsContent value="tests" className="space-y-4">
          <div className="bg-card border rounded-lg overflow-hidden">
            <div className="p-3 bg-muted/20 border-b flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Assigned Engineering Tests
              </h3>
              {isIncharge && (
                <span className="text-[11px] text-muted-foreground">
                  Click OK or NG to record official Lab Incharge decision
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b text-muted-foreground font-semibold">
                  <tr>
                    <th className="p-3 w-10">#</th>
                    <th className="p-3">Test Name</th>
                    <th className="p-3">Facility / Line</th>
                    <th className="p-3">Schedule</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Technician Remark</th>
                    <th className="p-3">Incharge Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {uniqueItems.map((item, index) => (
                    <tr key={item.id} className="hover:bg-muted/10">
                      <td className="p-3 text-muted-foreground">{index + 1}</td>
                      <td className="p-3">
                        <div className="font-semibold text-foreground">{item.test_name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {item.test_category} · I-Kit {item.ikit_length}
                        </div>
                      </td>
                      <td className="p-3">
                        {item.facility_code ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-muted">
                            {item.facility_name || item.facility_code}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                        {item.assigned_tech_name && (
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            PIC: {item.assigned_tech_name}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {item.planned_start ? (
                          <div className="text-[11px] text-foreground">
                            {new Date(item.planned_start).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">Unscheduled</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.status === "done"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : item.status === "inprogress"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                              : "bg-muted text-muted-foreground"
                            }`}
                        >
                          {item.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3">
                        {item.technician_remark ? (
                          <div>
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${item.technician_remark === "OK"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                                }`}
                            >
                              {item.technician_remark}
                            </span>
                            {item.technician_notes && (
                              <div className="text-[10px] text-muted-foreground mt-0.5 max-w-xs truncate">
                                {item.technician_notes}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">Pending run</span>
                        )}
                      </td>
                      <td className="p-3">
                        {item.decision ? (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${item.decision === "OK"
                              ? "bg-emerald-600 text-white"
                              : "bg-red-600 text-white"
                              }`}
                          >
                            {item.decision === "OK" ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {item.decision}
                          </span>
                        ) : isIncharge && item.status === "done" ? (
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-6 px-2 text-[10px] text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                              onClick={() =>
                                setDecisionItem({ id: item.id, decision: "OK", testName: item.test_name })
                              }
                            >
                              OK
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-6 px-2 text-[10px] text-red-600 border-red-300 hover:bg-red-50"
                              onClick={() =>
                                setDecisionItem({ id: item.id, decision: "NG", testName: item.test_name })
                              }
                            >
                              NG
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Requisition Details */}
        <TabsContent value="details" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card border rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
                {requestData.submission_type === "part" ? "Part & Supplier Information" : "Unit / Spec Information"}
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Submission Type</dt>
                  <dd className="font-semibold text-foreground capitalize mt-0.5">
                    {requestData.submission_type}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Sample Count</dt>
                  <dd className="font-mono font-semibold text-foreground mt-0.5">
                    {requestData.submission_type === "part"
                      ? requestData.part?.sample_qty || requestData.sample_count || 1
                      : requestData.sample_count || 1}
                  </dd>
                </div>

                {requestData.submission_type === "part" && requestData.part ? (
                  <>
                    <div>
                      <dt className="text-muted-foreground">Part No.</dt>
                      <dd className="font-mono font-semibold text-foreground mt-0.5">
                        {requestData.part.part_no || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Part Name</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.part.part_name || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Part Reservation Done</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.part.is_reserved || "No"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Supplier Name</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.part.supplier_name || "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Supplier Mfg Location</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.part.supplier_location || "—"}
                      </dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <dt className="text-muted-foreground">AC Model Code</dt>
                      <dd className="font-mono font-semibold text-foreground mt-0.5">
                        {requestData.model_code || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Product Make</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.product_make || "IFB"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Model Commercial Name</dt>
                      <dd className="font-semibold text-foreground mt-0.5">{requestData.model_name || "—"}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Indoor Unit (IDU) Serials</dt>
                      <dd className="font-mono text-foreground mt-0.5">
                        {requestData.serials
                          .filter((s) => s.unit_type === "IDU")
                          .map((s) => s.serial_no)
                          .join(", ") || "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Outdoor Unit (ODU) Serials</dt>
                      <dd className="font-mono text-foreground mt-0.5">
                        {requestData.serials
                          .filter((s) => s.unit_type === "ODU")
                          .map((s) => s.serial_no)
                          .join(", ") || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Unit Reservation No.</dt>
                      <dd className="font-mono font-semibold text-foreground mt-0.5">
                        {requestData.reservation_no || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Reservation Date</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.reservation_date
                          ? new Date(requestData.reservation_date).toLocaleDateString("en-IN")
                          : "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">Posting Details</dt>
                      <dd className="font-semibold text-foreground mt-0.5">
                        {requestData.sample_posting || "—"}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </div>

            <div className="bg-card border rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
                Requisition Parameters
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Test Event</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {requestData.event_type}
                    {requestData.event_other ? ` (${requestData.event_other})` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Standard</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {requestData.standard_ref || "IFB Standard"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Full Loaded for DV</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {requestData.full_loaded}
                    {requestData.full_loaded_remarks ? ` — ${requestData.full_loaded_remarks}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Need By Date</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {requestData.need_by_date
                      ? new Date(requestData.need_by_date).toLocaleDateString("en-IN")
                      : "—"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Testing Purpose</dt>
                  <dd className="text-foreground mt-0.5 bg-muted/30 p-2 rounded">
                    {requestData.purpose || "Validation testing"}
                  </dd>
                </div>
                {requestData.change_desc && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Changes / Modification Done</dt>
                    <dd className="text-foreground mt-0.5 bg-muted/30 p-2 rounded">
                      {requestData.change_desc}
                    </dd>
                  </div>
                )}
                {requestData.special_instruction && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Special Request</dt>
                    <dd className="text-foreground mt-0.5 bg-muted/30 p-2 rounded">
                      {requestData.special_instruction}
                    </dd>
                  </div>
                )}
                {requestData.additional_details && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Additional Details</dt>
                    <dd className="text-foreground mt-0.5 bg-muted/30 p-2 rounded">
                      {requestData.additional_details}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Attachments Card */}
          <div className="bg-card border rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
              Request Attachments ({(requestData as any).attachments?.length || 0})
            </h3>
            <RequestAttachmentsList
              requestId={requestData.id}
              attachments={(requestData as any).attachments || []}
            />
          </div>
        </TabsContent>

        {/* Tab 3: Timeline & Audits */}
        <TabsContent value="timeline" className="space-y-4">
          <div className="bg-card border rounded-lg p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
              Chronological Audit Trail
            </h3>
            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
              {requestData.timeline.map((item) => (
                <div key={item.id} className="relative">
                  <div
                    className={`absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-background ${item.kind === "ok"
                      ? "bg-emerald-600"
                      : item.kind === "bad"
                        ? "bg-red-600"
                        : "bg-primary"
                      }`}
                  />
                  <div className="text-xs font-semibold text-foreground">{item.action}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    by <span className="font-medium text-foreground">{item.user_name}</span> ·{" "}
                    {new Date(item.created_at).toLocaleString("en-IN")}
                  </div>
                  {item.comment && (
                    <div className="text-xs text-foreground bg-muted/40 p-2 rounded mt-1.5 border">
                      {item.comment}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab 4: Approvals */}
        <TabsContent value="approvals" className="space-y-4">
          <div className="bg-card border rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
              Multi-Stage Approval Decisions
            </h3>
            <div className="divide-y">
              {requestData.approvals.map((appr) => (
                <div key={appr.id} className="py-3 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-foreground">{appr.role_code} Approval</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${appr.decision === "approved"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : appr.decision === "pending"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                          }`}
                      >
                        {appr.decision.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Assigned to: <span className="text-foreground">{appr.approver_name}</span>
                    </div>
                    {appr.comment && (
                      <p className="text-xs text-foreground bg-muted/30 p-2 rounded mt-1.5 italic">
                        "{appr.comment}"
                      </p>
                    )}
                  </div>
                  <div className="text-right text-[11px] text-muted-foreground">
                    {appr.action_timestamp
                      ? new Date(appr.action_timestamp).toLocaleDateString("en-IN")
                      : "Pending"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab 5: NCRs */}
        <TabsContent value="ncrs" className="space-y-4">
          <div className="bg-card border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Non-Conformance Reports (NCR)
              </h3>
            </div>
            {requestData.ncrs.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No non-conformance defect reports raised against this request.
              </div>
            ) : (
              <div className="divide-y">
                {requestData.ncrs.map((ncr) => (
                  <div key={ncr.id} className="py-3 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/ncr`}
                          className="font-mono text-xs font-bold text-primary hover:underline"
                        >
                          {ncr.ncr_no}
                        </Link>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${ncr.severity === "Critical"
                            ? "bg-red-100 text-red-700"
                            : ncr.severity === "Major"
                              ? "bg-orange-100 text-orange-700"
                              : "bg-amber-100 text-amber-700"
                            }`}
                        >
                          {ncr.severity}
                        </span>
                        <span className="text-xs text-muted-foreground">· {ncr.status}</span>
                      </div>
                      <p className="text-xs text-foreground mt-1">{ncr.problem_description}</p>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(ncr.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 6: Report */}
        {requestData.report && (
          <TabsContent value="report" className="space-y-4">
            <div className="bg-card border rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">
                    {requestData.report.file_name}
                  </h4>
                  <div className="text-[11px] text-muted-foreground">
                    Published on {new Date(requestData.report.published_at).toLocaleDateString("en-IN")} ·{" "}
                    {requestData.report.total_tests} tests executed
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => router.push("/library")}
              >
                <Download className="h-3.5 w-3.5" />
                View in Library
              </Button>
            </div>
          </TabsContent>
        )}
      </Tabs>

      {/* Confirm Receive Dialog */}
      <ConfirmDialog
        open={isReceiveDialogOpen}
        onClose={() => setIsReceiveDialogOpen(false)}
        onConfirm={handleReceiveSample}
        title="Confirm Sample Intake"
        message={`Are you sure you want to mark ${requestData.request_no} as physically received in the DQA Lab? This transitions the request to RECEIVED state and enables test block scheduling.`}
        confirmText="Confirm Sample Receipt"
        variant="default"
      />

      {/* Official Decision Dialog */}
      {decisionItem && (
        <AppDialog
          open={!!decisionItem}
          onClose={() => setDecisionItem(null)}
          title={`Record Incharge Decision: ${decisionItem.decision}`}
          description={`Setting official lab outcome for "${decisionItem.testName}"`}
          maxWidth="max-w-md"
          footer={
            <div className="flex justify-end gap-2 w-full">
              <Button variant="outline" size="sm" onClick={() => setDecisionItem(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                className={decisionItem.decision === "NG" ? "bg-red-600 hover:bg-red-700" : ""}
                onClick={handleRecordDecision}
                disabled={isActionSubmitting}
              >
                {isActionSubmitting ? "Recording..." : `Confirm ${decisionItem.decision}`}
              </Button>
            </div>
          }
        >
          <div className="space-y-3 p-2 text-xs">
            <p className="text-muted-foreground">
              As the DQA Lab Incharge, your decision will finalize the test line item.
            </p>
            <div>
              <label className="font-semibold block mb-1">Decision Justification / Remark</label>
              <textarea
                value={decisionComment}
                onChange={(e) => setDecisionComment(e.target.value)}
                placeholder="e.g. Meets standard rated performance / Non-conformance observed"
                className="w-full h-20 rounded border p-2 text-xs bg-background"
              />
            </div>
          </div>
        </AppDialog>
      )}

      {/* Force Close Dialog */}
      <AppDialog
        open={isForceCloseDialogOpen}
        onClose={() => setIsForceCloseDialogOpen(false)}
        title="Incharge Override: Force Close Request"
        description="Permanently close this test requisition before all normal workflow steps are completed"
        maxWidth="max-w-md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsForceCloseDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isActionSubmitting}
              onClick={handleForceClose}
            >
              {isActionSubmitting ? "Closing..." : "Force Close Request"}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-2 text-xs">
          <p className="text-amber-600 dark:text-amber-400 font-medium">
            Warning: This action requires an audit justification and will immediately transition the request to CLOSED state.
          </p>
          <div>
            <label className="font-semibold block mb-1">Administrative Justification *</label>
            <textarea
              value={forceCloseReason}
              onChange={(e) => setForceCloseReason(e.target.value)}
              placeholder="e.g. Prototype replaced by ECN revision 2; tests superseded"
              className="w-full h-20 rounded border p-2 text-xs bg-background"
              required
            />
          </div>
        </div>
      </AppDialog>

      {/* Stage-Gate Approval Confirmation Dialog */}
      {approvalActionType === "approve" && pendingApproval && (
        <ConfirmDialog
          open={Boolean(approvalActionType)}
          onClose={() => setApprovalActionType(null)}
          onConfirm={handleApprovalSubmit}
          title={`Approve Requisition: ${requestData.request_no}`}
          message={`Are you sure you want to approve this test request for ${requestData.model_name}? It will advance to the next workflow stage.`}
          confirmText="Confirm Approval"
          variant="default"
          isLoading={isApprovalSubmitting}
        />
      )}

      {/* Return or Reject Remarks Dialog */}
      {(approvalActionType === "return" || approvalActionType === "reject") && pendingApproval && (
        <AppDialog
          open={Boolean(approvalActionType)}
          onClose={() => setApprovalActionType(null)}
          title={`${approvalActionType === "return" ? "Return Request for Revision" : "Reject Requisition"
            }: ${requestData.request_no}`}
          description="Provide detailed feedback and mandatory remarks for the engineering requestor."
          size="md"
          primaryActionLabel={approvalActionType === "return" ? "Return with Remarks" : "Confirm Rejection"}
          primaryActionVariant={approvalActionType === "return" ? "default" : "destructive"}
          isLoading={isApprovalSubmitting}
          onPrimaryAction={handleApprovalSubmit}
        >
          <div className="space-y-3 pt-2">
            <label className="text-xs font-semibold text-foreground">
              Reviewer Justification Comments <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder={`Enter specific reasons for ${approvalActionType === "return" ? "returning" : "rejecting"
                } this requisition...`}
              value={approvalComment}
              onChange={(e) => setApprovalComment(e.target.value)}
              className="text-xs min-h-[90px]"
              autoFocus
            />
          </div>
        </AppDialog>
      )}

      {/* 3-Step Allot Tests Wizard Dialog */}
      {requestData && (
        <AllotTestsDialog
          isOpen={isAllotDialogOpen}
          onClose={() => setIsAllotDialogOpen(false)}
          request={requestData}
          onSuccess={async () => {
            await fetchRequest();
          }}
        />
      )}

      {/* Add / Edit Tests Re-Approval Dialog */}
      {requestData && (
        <AddEditTestsDialog
          isOpen={isAddTestsDialogOpen}
          onClose={() => setIsAddTestsDialogOpen(false)}
          request={requestData}
          onSuccess={async () => {
            await fetchRequest();
          }}
        />
      )}

      {/* Edit Request Incharge Override Dialog */}
      {requestData && (
        <EditRequestDialog
          isOpen={isEditDialogOpen}
          onClose={() => setIsEditDialogOpen(false)}
          request={requestData}
          onSuccess={async () => {
            await fetchRequest();
          }}
        />
      )}

      {/* Advance Request Machine & Reservation Details Dialog */}
      <AppDialog
        isOpen={isArDetailsOpen}
        onClose={() => setIsArDetailsOpen(false)}
        title={`Complete Machine Details · ${requestData?.request_no || ""}`}
        description="Enter Model, IDU/ODU Serial Numbers, and Unit Reservation details to trigger Logistics Approval."
        size="lg"
        primaryActionLabel="Save & Trigger Logistics Approval"
        primaryActionDisabled={isArSubmitting}
        isLoading={isArSubmitting}
        onPrimaryAction={handleCompleteArDetails}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-medium">
                Model No. <span className="text-rose-500">*</span>
              </label>
              <Input value={arModelNo} onChange={(e) => setArModelNo(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="font-medium">
                Model Name <span className="text-rose-500">*</span>
              </label>
              <Input value={arModelName} onChange={(e) => setArModelName(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="font-medium">Product Make</label>
              <Input value={arProductMake} onChange={(e) => setArProductMake(e.target.value)} className="h-9 text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-medium">
                Unit Reservation No. <span className="text-rose-500">*</span>
              </label>
              <Input value={arReservationNo} onChange={(e) => setArReservationNo(e.target.value)} className="h-9 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="font-medium">
                Reservation Date <span className="text-rose-500">*</span>
              </label>
              <Input type="date" value={arReservationDate} onChange={(e) => setArReservationDate(e.target.value)} className="h-9 text-xs" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-medium">
              Machine Serial Numbers (IDU &amp; ODU) <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {arSerials.map((pair, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded border p-2 bg-muted/20">
                  <Input
                    placeholder={`Sample #${idx + 1} IDU Serial`}
                    value={pair.idu}
                    onChange={(e) =>
                      setArSerials((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, idu: e.target.value } : r))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                  <Input
                    placeholder={`Sample #${idx + 1} ODU Serial`}
                    value={pair.odu}
                    onChange={(e) =>
                      setArSerials((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, odu: e.target.value } : r))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AppDialog>
      {/* Super Admin Permanent Delete Confirmation */}
      {effectiveRole === "SUPER_ADMIN" && requestData && (
        <ConfirmDialog
          open={isDeleteConfirmOpen}
          onOpenChange={setIsDeleteConfirmOpen}
          title={`Permanently Delete ${requestData.request_no}?`}
          message="This Super Admin action permanently deletes this test request, all scheduled or running lab blocks, attachments, approvals, NCRs, and the entire audit trail. This cannot be undone."
          confirmLabel="Permanently Delete"
          variant="destructive"
          isLoading={isDeletingRequest}
          onConfirm={handleSuperAdminDelete}
        />
      )}
    </div>
  );
}
