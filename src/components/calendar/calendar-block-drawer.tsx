"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { LabFacility } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/common/dialog/app-dialog";
import { RequestAttachmentsList } from "@/components/requests/request-attachments-list";
import {
  X,
  Lock,
  Unlock,
  Trash2,
  ExternalLink,
  Clock,
  AlertTriangle,
  MoveRight,
} from "lucide-react";

export interface CalendarBlockDrawerProps {
  block: any | null;
  facilities: LabFacility[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatDuration(mins?: number): string {
  const m = Number(mins) || 0;
  if (m <= 0) return "0 min";
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h > 0 && rem > 0) return `${h} h ${rem} min`;
  if (h > 0) return `${h} h`;
  return `${rem} min`;
}

function formatDateTime(val?: string | Date | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function toDatetimeLocalValue(val?: string | Date | null): string {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CalendarBlockDrawer({
  block,
  facilities,
  isOpen,
  onClose,
  onSuccess,
}: CalendarBlockDrawerProps) {
  const router = useRouter();
  const { effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [mounted, setMounted] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const [moveStart, setMoveStart] = useState("");
  const [moveFacilityId, setMoveFacilityId] = useState<string>("1");
  const [moveReason, setMoveReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmUnschedule, setConfirmUnschedule] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      const timer = setTimeout(() => setIsVisible(true), 20);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setIsRendered(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (block) {
      setMoveStart(toDatetimeLocalValue(block.planned_start));
      setMoveFacilityId(String(block.facility_id || "1"));
      setMoveReason("");
      setConfirmUnschedule(false);
    }
  }, [block, isOpen]);

  if (!mounted || !isRendered || !block) return null;

  const isAuthorized = effectiveRole === "INC" || effectiveRole === "SUPER_ADMIN";
  const isLocked = Boolean(block.is_locked === 1 || block.is_locked === true);
  const isRunningOrDone = ["inprogress", "ended", "completed", "cancelled"].includes(block.status);

  const handleToggleLock = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_lock",
          block_id: block.id || block.block_id,
          is_locked: !isLocked,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update lock status");

      notify({
        type: "SUCCESS",
        title: !isLocked ? "Test Locked" : "Test Unlocked",
        message: data.message,
      });
      onSuccess?.();
      onClose();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Lock Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplan = async () => {
    if (!moveStart) {
      notify({ type: "WARNING", title: "Start Time Required", message: "Please choose a new start date and time." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "replan_block",
          block_id: block.id || block.block_id,
          planned_start: moveStart,
          facility_id: Number(moveFacilityId),
          reason: moveReason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to re-plan test");

      notify({
        type: "SUCCESS",
        title: "Test Re-Planned",
        message: data.message,
      });
      onSuccess?.();
      onClose();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Re-Plan Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnschedule = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel_block",
          block_id: block.id || block.block_id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to unschedule test");

      notify({
        type: "SUCCESS",
        title: "Test Unscheduled",
        message: data.message,
      });
      setConfirmUnschedule(false);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Unschedule Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadgeClass =
    block.status === "inprogress"
      ? "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
      : block.status === "completed" || block.status === "ended"
      ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300"
      : block.status === "delayed"
      ? "bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-300"
      : "bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300";

  const delays: any[] = Array.isArray(block.delays) ? block.delays : [];
  const history: any[] = Array.isArray(block.history) ? block.history : [];

  return createPortal(
    <>
      <div
        className={`fixed inset-0 z-[150] flex justify-end bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 ${
          isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      >
        <div
          className={`w-full max-w-xl bg-card border-l shadow-2xl flex flex-col h-full transform transition-transform duration-300 ease-out ${
            isVisible ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 px-5 border-b flex items-start justify-between bg-muted/20">
            <div className="space-y-1 pr-4">
              <div className="text-[11px] font-medium text-muted-foreground">
                {block.block_kind === "special" ? "Special block" : "Test block"} ·{" "}
                {block.facility_name || block.facility_code}
              </div>
              <h2 className="text-base font-bold text-foreground leading-snug">
                {block.title}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${statusBadgeClass}`}>
                  {block.status}
                </span>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                )}
                {block.ikit_length && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-muted text-muted-foreground">
                    I-Kit {block.ikit_length}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {/* Key Metadata */}
            <dl className="grid grid-cols-[115px_1fr] gap-y-2.5 gap-x-3 text-xs">
              <dt className="text-muted-foreground">Planned</dt>
              <dd className="font-mono font-semibold text-foreground">
                {formatDateTime(block.planned_start)} → {formatDateTime(block.planned_end)}
              </dd>

              {block.actual_start && (
                <>
                  <dt className="text-muted-foreground">Actual</dt>
                  <dd className="font-mono font-semibold text-foreground">
                    {formatDateTime(block.actual_start)} →{" "}
                    {block.actual_end ? formatDateTime(block.actual_end) : "running"}
                  </dd>
                </>
              )}

              {block.request_no && (
                <>
                  <dt className="text-muted-foreground">Request</dt>
                  <dd className="font-medium text-foreground">
                    <Link
                      href={`/requests/${block.request_id}`}
                      onClick={onClose}
                      className="text-primary font-mono font-semibold hover:underline"
                    >
                      {block.request_no}
                    </Link>
                    {block.model_code ? ` · ${block.model_code}` : ""}
                  </dd>
                </>
              )}

              {block.requestor_name && (
                <>
                  <dt className="text-muted-foreground">Requestor</dt>
                  <dd className="font-medium text-foreground">{block.requestor_name}</dd>
                </>
              )}

              {(block.run_minutes !== undefined || block.install_minutes !== undefined) && (
                <>
                  <dt className="text-muted-foreground">Breakdown</dt>
                  <dd className="text-foreground">
                    Test {formatDuration(block.run_minutes)} · Install{" "}
                    {formatDuration(block.install_minutes)} · Conditioning{" "}
                    {formatDuration(block.condition_minutes)} · Buffer{" "}
                    {formatDuration(block.buffer_minutes)}
                  </dd>
                </>
              )}

              <dt className="text-muted-foreground">Mode</dt>
              <dd className="text-foreground">
                {block.scheduling_mode === "manual"
                  ? "Manual date & time"
                  : "AUTO (next vacant)"}
              </dd>
            </dl>

            {/* Delays Section */}
            {delays.length > 0 && (
              <div className="space-y-2 pt-3 border-t">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Delays ({delays.length})
                </h3>
                <div className="space-y-2">
                  {delays.map((d) => (
                    <div key={d.id} className="rounded-lg border bg-rose-50/40 dark:bg-rose-950/20 p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {d.delay_minutes} min · {d.delay_reason}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDateTime(d.logged_at)}
                          {d.logged_by_name ? ` · ${d.logged_by_name}` : ""}
                        </span>
                      </div>
                      {d.notes && (
                        <div className="text-[11px] text-muted-foreground">{d.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Re-plan Section (Only for INC / SUPER_ADMIN on non-running tests) */}
            {isAuthorized && !isRunningOrDone && (
              <div className="space-y-2.5 pt-3 border-t">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Re-plan
                  </h3>
                  <span className="px-1.5 py-0.5 rounded border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold uppercase">
                    Incharge Override
                  </span>
                </div>

                {isLocked ? (
                  <div className="flex items-center gap-2 p-3 rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>
                      This test is locked and cannot be moved or unscheduled. Unlock it first to re-plan.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2.5 rounded-lg border bg-muted/20 p-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">
                          New Start (IST)
                        </label>
                        <Input
                          type="datetime-local"
                          value={moveStart}
                          onChange={(e) => setMoveStart(e.target.value)}
                          className="h-8 text-xs font-mono bg-background"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-muted-foreground mb-1">
                          Facility / Line
                        </label>
                        <select
                          value={moveFacilityId}
                          onChange={(e) => setMoveFacilityId(e.target.value)}
                          className="w-full h-8 px-2 text-xs border rounded-md bg-background text-foreground"
                        >
                          {facilities.map((f) => (
                            <option key={f.id} value={String(f.id)}>
                              {f.facility_name} ({f.facility_code})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Optional reason for re-planning..."
                        value={moveReason}
                        onChange={(e) => setMoveReason(e.target.value)}
                        className="h-8 text-xs bg-background flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={submitting}
                        onClick={handleReplan}
                        className="h-8 px-3 text-xs gap-1.5 cursor-pointer"
                      >
                        <MoveRight className="h-3.5 w-3.5" />
                        <span>Move</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Attachments Section */}
            {block.request_id && Array.isArray(block.attachments) && block.attachments.length > 0 && (
              <div className="space-y-2 pt-3 border-t">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Request Attachments ({block.attachments.length})
                </h3>
                <RequestAttachmentsList
                  requestId={Number(block.request_id)}
                  attachments={block.attachments}
                  compact={true}
                />
              </div>
            )}

            {/* Plan History Section */}
            <div className="space-y-2.5 pt-3 border-t">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Plan History
              </h3>
              <dl className="grid grid-cols-[115px_1fr] gap-y-2 gap-x-3 text-xs">
                <dt className="text-muted-foreground">Baseline</dt>
                <dd className="font-mono text-foreground">
                  {formatDateTime(block.planned_start)} → {formatDateTime(block.base_end || block.planned_end)}
                </dd>
              </dl>

              {history.length > 0 ? (
                <ul className="space-y-2.5 pl-3 border-l-2 border-border mt-2">
                  {history.map((h) => (
                    <li key={h.id} className="space-y-0.5 text-xs">
                      <div className="font-semibold text-foreground capitalize">
                        {h.shift_type}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {h.actor_name || "Lab Incharge"} · {formatDateTime(h.created_at)}
                      </div>
                      {h.old_start && h.new_start && (
                        <div className="text-[11px] font-mono text-foreground">
                          {formatDateTime(h.old_start)} → {formatDateTime(h.new_start)}
                        </div>
                      )}
                      {h.reason && (
                        <div className="text-[11px] bg-muted/40 rounded px-2 py-1 text-muted-foreground mt-1">
                          {h.reason}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-[11px] text-muted-foreground italic">
                  Unchanged since first allotment.
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t bg-muted/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isAuthorized && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={handleToggleLock}
                  className="h-8 px-3 text-xs gap-1.5 cursor-pointer"
                >
                  {isLocked ? (
                    <>
                      <Unlock className="h-3.5 w-3.5" />
                      <span>Unlock</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Lock</span>
                    </>
                  )}
                </Button>
              )}

              {isAuthorized && !isRunningOrDone && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting || isLocked}
                  onClick={() => setConfirmUnschedule(true)}
                  className="h-8 px-3 text-xs text-rose-600 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1.5 cursor-pointer"
                  title={isLocked ? "Unlock this test before unscheduling" : "Return test to unscheduled tray"}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Unschedule</span>
                </Button>
              )}
            </div>

            {block.request_id ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onClose();
                  router.push(`/requests/${block.request_id}`);
                }}
                className="h-8 px-3.5 text-xs gap-1.5 cursor-pointer ml-auto"
              >
                <span>Open Request</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                className="h-8 px-3 text-xs cursor-pointer ml-auto"
              >
                Close
              </Button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmUnschedule}
        onClose={() => setConfirmUnschedule(false)}
        onConfirm={handleUnschedule}
        title="Unschedule Test Block"
        message={`Are you sure you want to unschedule "${block.title}"? The test will be returned to the Unscheduled Tray.`}
        confirmLabel="Unschedule"
        variant="destructive"
        isLoading={submitting}
      />
    </>,
    document.body
  );
}
