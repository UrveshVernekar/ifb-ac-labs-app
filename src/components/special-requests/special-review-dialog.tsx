"use client";

import React, { useEffect, useState } from "react";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useNotification } from "@/hooks/use-notification";
import { useAuth } from "@/hooks/use-auth";
import { Check, Undo2, X, AlertTriangle, Paperclip, Download, Eye, CalendarPlus, Lock } from "lucide-react";

export interface SpecialReviewDialogProps {
  specialId: number | null;
  mode: "review" | "place" | "view";
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatDateTime(val?: string | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function SpecialReviewDialog({
  specialId,
  mode,
  isOpen,
  onClose,
  onSuccess,
}: SpecialReviewDialogProps) {
  const { user, effectiveRole } = useAuth();
  const { notify } = useNotification();
  const [details, setDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [comment, setComment] = useState("");
  const [lockBlock, setLockBlock] = useState(true);

  useEffect(() => {
    if (!isOpen || !specialId) return;
    setComment("");
    setLockBlock(true);
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/special-requests/${specialId}`);
        if (res.ok && active) {
          setDetails(await res.json());
        }
      } catch (err) {
        console.error("Failed to load special request:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isOpen, specialId]);

  const handleDecision = async (decision: "approved" | "returned" | "rejected") => {
    if (!specialId) return;
    if ((decision === "returned" || decision === "rejected") && !comment.trim()) {
      notify({
        type: "WARNING",
        title: "Comment Required",
        message: "Please enter a comment to return or reject this special request.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const pendingList = (details?.approvals || []).filter((a: any) => a.decision === "pending");
      const matching = pendingList.find((a: any) =>
        effectiveRole === "SUPER_ADMIN" ? true : a.role_code === effectiveRole
      );
      const res = await fetch(`/api/special-requests/${specialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          approval_id: matching?.id,
          decision,
          comment: comment.trim(),
          user_id: user?.id || 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to submit evaluation");
      notify({
        type: decision === "approved" ? "SUCCESS" : decision === "returned" ? "WARNING" : "ERROR",
        title: `Special Request ${decision.charAt(0).toUpperCase() + decision.slice(1)}`,
        message: `${details?.special_no || "Special request"} has been ${decision}.`,
      });
      onClose();
      onSuccess?.();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Action Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOnCalendar = async () => {
    if (!specialId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/special-requests/${specialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "place_on_calendar",
          lock: lockBlock,
          user_id: user?.id || 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to place on calendar");
      notify({
        type: "SUCCESS",
        title: "Placed on Master Calendar",
        message: json.message || "Special request scheduled on Master Calendar.",
      });
      onClose();
      onSuccess?.();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Placement Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingApprovals = (details?.approvals || []).filter((a: any) => a.decision === "pending");
  const canEvaluate =
    mode === "review" &&
    details?.state === "PENDING" &&
    pendingApprovals.some((a: any) =>
      effectiveRole === "SUPER_ADMIN"
        ? true
        : a.role_code === effectiveRole &&
          (a.role_code !== "RD" || !details.rd_approver_id || Number(details.rd_approver_id) === Number(user?.id))
    );

  const canPlace =
    (mode === "place" || details?.state === "APPROVED") &&
    details?.state === "APPROVED" &&
    (effectiveRole === "INC" || effectiveRole === "SUPER_ADMIN");

  const impactCount = details?.impact_blocks?.length || 0;

  return (
    <AppDialog
      isOpen={isOpen}
      onClose={onClose}
      title={details ? `Special Request · ${details.special_no}` : "Special Request"}
      description={details?.request_type || "Loading special request details..."}
      size="lg"
    >
      {loading || !details ? (
        <div className="py-8 text-center text-xs text-muted-foreground">Loading details...</div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3">
            <div>
              <div className="text-[11px] text-muted-foreground">Type</div>
              <div className="font-semibold text-foreground">{details.request_type}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Urgency</div>
              <Badge variant={details.urgency === "Normal" ? "secondary" : "destructive"} className="text-[10px] mt-0.5">
                {details.urgency}
              </Badge>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Start Window</div>
              <div className="font-mono font-medium">{formatDateTime(details.start_time)}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">End Window</div>
              <div className="font-mono font-medium">{formatDateTime(details.end_time)}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Lab / Line</div>
              <div className="font-medium">{details.facility_name || "Selected Lab"}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Raised By</div>
              <div className="font-medium">{details.created_by_name || "User"}</div>
            </div>
            <div className="col-span-2">
              <div className="text-[11px] text-muted-foreground">Reason</div>
              <div className="text-foreground whitespace-pre-wrap mt-0.5">{details.reason}</div>
            </div>
          </div>

          {/* Impact Warning */}
          <div
            className={`rounded-lg border p-3 flex items-start gap-2 ${
              impactCount > 0
                ? "bg-amber-50/80 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200"
                : "bg-emerald-50/80 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200"
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {impactCount > 0
                ? `If placed on the calendar now, this window overlaps with ${impactCount} scheduled block(s).`
                : "No conflicting scheduled blocks found in this time window."}
            </div>
          </div>

          {/* Approval Trail */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Approval Chain (QA HOD + R&D Engineer)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(details.approvals || []).map((a: any) => (
                <div key={a.id} className="rounded-md border p-2.5 bg-muted/10 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{a.role_code === "HOD" ? "QA HOD" : "R&D Engineer"}</div>
                    <div className="text-[11px] text-muted-foreground">{a.approver_name || "Assigned Role"}</div>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      a.decision === "approved"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]"
                        : a.decision === "pending"
                          ? "bg-amber-50 text-amber-700 border-amber-200 text-[10px]"
                          : "bg-rose-50 text-rose-700 border-rose-200 text-[10px]"
                    }
                  >
                    {a.decision}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Attachments */}
          {Array.isArray(details.attachments) && details.attachments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Paperclip className="h-3.5 w-3.5" />
                Attachments ({details.attachments.length})
              </div>
              <div className="space-y-1">
                {details.attachments.map((att: any) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between rounded border px-2.5 py-1.5 bg-muted/20"
                  >
                    <span className="truncate font-medium">{att.original_name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`/api/special-requests/${details.id}/attachments/${att.id}?inline=1`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                      >
                        <Eye className="h-3 w-3" /> View
                      </a>
                      <a
                        href={`/api/special-requests/${details.id}/attachments/${att.id}`}
                        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        <Download className="h-3 w-3" /> Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review Controls */}
          {canEvaluate && (
            <div className="space-y-3 pt-2 border-t">
              <div className="space-y-1">
                <label className="text-xs font-medium">
                  Comment <span className="text-muted-foreground">(mandatory to return / reject)</span>
                </label>
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  placeholder="Enter remarks..."
                  className="text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDecision("rejected")}
                  className="text-rose-600 border-rose-300 hover:bg-rose-50 gap-1 text-xs cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDecision("returned")}
                  className="text-amber-700 border-amber-300 hover:bg-amber-50 gap-1 text-xs cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Return
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDecision("approved")}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1 text-xs cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </Button>
              </div>
            </div>
          )}

          {/* Place on Calendar Controls */}
          {canPlace && (
            <div className="space-y-3 pt-2 border-t">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockBlock}
                  onChange={(e) => setLockBlock(e.target.checked)}
                />
                <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Lock block on Master Calendar (prevent automatic rescheduling)</span>
              </label>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  disabled={submitting}
                  onClick={handlePlaceOnCalendar}
                  className="gap-1.5 text-xs cursor-pointer"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Place on Master Calendar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppDialog>
  );
}
