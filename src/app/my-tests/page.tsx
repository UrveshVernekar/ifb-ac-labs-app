"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { AppDialog, ConfirmDialog } from "@/components/common/dialog/app-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Play,
  Pause,
  CheckCircle,
  Clock,
  AlertTriangle,
  AlertOctagon,
  Calendar,
  CalendarPlus,
  ShieldAlert,
  Trash2,
  X,
  Check,
  RotateCcw,
} from "lucide-react";

// Standard delay reasons from DQA portal specification
const DELAY_REASONS = [
  "Power failure",
  "Machine issue",
  "Sample preparation",
  "Sensor / instrumentation",
  "Environmental condition out of spec",
  "Other",
];

function padZero(num: number) {
  return num < 10 ? `0${num}` : `${num}`;
}

function formatHMS(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${padZero(hrs)}:${padZero(mins)}:${padZero(secs)}`;
}

function formatDurationMinutes(minutes: number) {
  if (!minutes || minutes <= 0) return "0 min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h} h ${m} min`;
  if (h > 0) return `${h} h`;
  return `${m} min`;
}

export default function MyTestsPage() {
  const { user, effectiveRole, activeLab } = useAuth();
  const { notify } = useNotification();

  const [blocks, setBlocks] = useState<any[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Modals state
  const [activeModalBlock, setActiveModalBlock] = useState<any | null>(null);
  const [delayModalOpen, setDelayModalOpen] = useState(false);
  const [endWithDelayModalOpen, setEndWithDelayModalOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [deleteBlockModalOpen, setDeleteBlockModalOpen] = useState(false);
  const [ncrModalOpen, setNcrModalOpen] = useState(false);
  const [scheduleReceivedModalOpen, setScheduleReceivedModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form inputs
  const [delayDurationMinutes, setDelayDurationMinutes] = useState(30);
  const [delayReason, setDelayReason] = useState("Power failure");
  const [delayNotes, setDelayNotes] = useState("");
  const [completionRemark, setCompletionRemark] = useState<"OK" | "NG">("OK");
  const [measuredSummary, setMeasuredSummary] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [ncrTitle, setNcrTitle] = useState("");
  const [ncrSeverity, setNcrSeverity] = useState<"Critical" | "Major" | "Minor">("Major");
  const [ncrDescription, setNcrDescription] = useState("");

  // Role validation: Lab Technician, Lab Incharge, Super Admin
  const isAuthorized =
    effectiveRole === "TECH" ||
    effectiveRole === "INC" ||
    effectiveRole === "SUPER_ADMIN";

  // Fetch test execution queue & received unscheduled requests
  const fetchBlocks = async () => {
    try {
      const labId = activeLab?.id || 1;
      const techParam =
        effectiveRole === "TECH" && user?.id ? `&technicianId=${user.id}` : "";
      
      const [execRes, calRes] = await Promise.all([
        fetch(`/api/tests/execution?labId=${labId}&role=${effectiveRole}${techParam}`),
        fetch(`/api/calendar?labId=${labId}`),
      ]);

      if (execRes.ok) {
        const json = await execRes.json();
        const list: any[] = json.blocks || [];
        setBlocks(list);

        // Keep or select active test
        if (!selectedBlockId || !list.some((b) => b.id === selectedBlockId)) {
          const inProgress = list.find((b) => b.status === "inprogress" || (b.status === "delayed" && b.actual_start && !b.actual_end));
          const ended = list.find((b) => b.status === "ended" || (b.actual_end && b.status !== "completed"));
          const planned = list.find((b) => b.status === "planned" || (b.status === "delayed" && !b.actual_start));
          const initial = inProgress || ended || planned || list[0];
          if (initial) setSelectedBlockId(initial.id);
        }
      }

      if (calRes.ok) {
        const calJson = await calRes.json();
        // Group unscheduled items by request
        const unItems: any[] = calJson.unscheduled || [];
        const grpMap: Record<number, any> = {};
        unItems.forEach((it) => {
          if (!grpMap[it.request_id]) {
            grpMap[it.request_id] = {
              request_id: it.request_id,
              request_no: it.request_no,
              model_code: it.model_code,
              model_name: it.model_name,
              items: [],
            };
          }
          grpMap[it.request_id].items.push(it);
        });
        setReceivedRequests(Object.values(grpMap));
      }
    } catch (err) {
      console.error("Failed to load test executions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlocks();
  }, [activeLab, user, effectiveRole]);

  // Live timer interval (ticks every 1000ms)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filtered views
  const runningOrActiveBlock = useMemo(() => {
    if (selectedBlockId) {
      const found = blocks.find((b) => b.id === selectedBlockId);
      if (found) return found;
    }
    return (
      blocks.find((b) => b.status === "inprogress" || (b.status === "delayed" && b.actual_start && !b.actual_end)) ||
      blocks.find((b) => b.status === "ended" || (b.actual_end && b.status !== "completed")) ||
      blocks.find((b) => b.status === "planned" || (b.status === "delayed" && !b.actual_start)) ||
      null
    );
  }, [blocks, selectedBlockId]);

  const upcomingBlocks = useMemo(() => {
    return blocks
      .filter((b) => (b.status === "planned" || (b.status === "delayed" && !b.actual_start)) && b.id !== runningOrActiveBlock?.id)
      .slice(0, 5);
  }, [blocks, runningOrActiveBlock]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [facilityFilter, setFacilityFilter] = useState<string>("ALL");

  const todayAndUpcomingList = useMemo(() => {
    return blocks.filter((b) => {
      if (b.status === "completed" || b.status === "cancelled") return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (facilityFilter !== "ALL" && b.facility_code !== facilityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${b.title || ""} ${b.request_no || ""} ${b.model_code || ""} ${b.model_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [blocks, statusFilter, facilityFilter, searchQuery]);

  const facilityOptions = useMemo(() => {
    const set = new Set<string>();
    blocks.forEach((b) => {
      if (b.facility_code) set.add(b.facility_code);
    });
    return Array.from(set).sort();
  }, [blocks]);

  const completedList = useMemo(() => {
    return blocks
      .filter((b) => b.status === "completed")
      .slice(-8)
      .reverse();
  }, [blocks]);

  // State flags for the selected block
  const isSelectedRunning = Boolean(
    runningOrActiveBlock &&
      (runningOrActiveBlock.status === "inprogress" ||
        (runningOrActiveBlock.status === "delayed" && runningOrActiveBlock.actual_start && !runningOrActiveBlock.actual_end))
  );

  const isSelectedEnded = Boolean(
    runningOrActiveBlock &&
      (runningOrActiveBlock.status === "ended" ||
        (runningOrActiveBlock.actual_end && runningOrActiveBlock.status !== "completed" && runningOrActiveBlock.status !== "cancelled"))
  );

  const isSelectedStartable = Boolean(
    runningOrActiveBlock && !isSelectedRunning && !isSelectedEnded && runningOrActiveBlock.status !== "completed" && runningOrActiveBlock.status !== "cancelled"
  );

  // Calculations for Running Now card
  const timerData = useMemo(() => {
    if (!runningOrActiveBlock) {
      return { elapsedStr: "00:00:00", remainingStr: "00:00:00", isOverrun: false, percent: 0 };
    }

    const b = runningOrActiveBlock;
    const pStart = new Date(b.planned_start).getTime();
    const pEnd = new Date(b.planned_end).getTime();
    const aStart = b.actual_start ? new Date(b.actual_start).getTime() : pStart;
    const aEnd = b.actual_end ? new Date(b.actual_end).getTime() : null;
    const now = currentTime.getTime();

    const scheduledDurationMs = Math.max(60 * 1000, pEnd - pStart);
    const effectiveEnd = aStart + scheduledDurationMs;
    const totalPlannedSecs = scheduledDurationMs / 1000;

    if (isSelectedRunning) {
      const elapsedSecs = Math.max(0, (now - aStart) / 1000);
      const isLate = now > effectiveEnd;
      const remainingSecs = isLate ? (now - effectiveEnd) / 1000 : (effectiveEnd - now) / 1000;
      const pct = Math.min(100, Math.max(0, (elapsedSecs / totalPlannedSecs) * 100));

      return {
        elapsedStr: formatHMS(elapsedSecs),
        remainingStr: isLate ? `+${formatHMS(remainingSecs)}` : formatHMS(remainingSecs),
        isOverrun: isLate,
        percent: pct,
      };
    }

    if (isSelectedEnded) {
      const endTimestamp = aEnd || now;
      const elapsedSecs = Math.max(0, (endTimestamp - aStart) / 1000);
      const isLate = endTimestamp > effectiveEnd;
      const overrunSecs = isLate ? (endTimestamp - effectiveEnd) / 1000 : 0;

      return {
        elapsedStr: formatHMS(elapsedSecs),
        remainingStr: isLate ? `+${formatHMS(overrunSecs)}` : "00:00:00",
        isOverrun: isLate,
        percent: 100,
      };
    }

    // Startable / Planned
    const totalSecs = Math.max(0, (pEnd - pStart) / 1000);
    return {
      elapsedStr: "00:00:00",
      remainingStr: formatHMS(totalSecs),
      isOverrun: false,
      percent: 0,
    };
  }, [runningOrActiveBlock, currentTime, isSelectedRunning, isSelectedEnded]);

  // Action: Start Test
  const handleStart = async (block: any) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/tests/execution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          block_id: block.id,
          user_id: user?.id || 1,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to start test");
      }

      notify({
        type: "SUCCESS",
        title: "Test Started",
        message: `"${block.title}" is now running on Station ${block.facility_code}. Live timer started.`,
      });

      setSelectedBlockId(block.id);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Action Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Trigger End Test
  const handleEndClick = (block: any) => {
    setActiveModalBlock(block);
    const pEnd = new Date(block.planned_end).getTime();
    const now = currentTime.getTime();
    const isLate = now > pEnd + 60 * 1000; // Overrun by at least 1 min

    if (isLate) {
      const lateMins = Math.round((now - pEnd) / (60 * 1000));
      setDelayDurationMinutes(lateMins);
      setDelayReason("Machine issue");
      setDelayNotes(`Test overrun by ${lateMins} min beyond planned schedule.`);
      setEndWithDelayModalOpen(true);
    } else {
      executeEndTest(block, null);
    }
  };

  const executeEndTest = async (block: any, delayData: any | null) => {
    setSubmitting(true);
    try {
      const payload: any = {
        action: "end",
        block_id: block.id,
        user_id: user?.id || 1,
      };

      if (delayData) {
        payload.delay_reason = delayData.reason;
        payload.delay_minutes = delayData.minutes;
        payload.notes = delayData.notes;
      }

      const res = await fetch("/api/tests/execution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to end test");
      }

      notify({
        type: "SUCCESS",
        title: "Test Execution Ended",
        message: `"${block.title}" has ended. Ready for technician observation report.`,
      });

      setEndWithDelayModalOpen(false);
      setActiveModalBlock(null);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "End Test Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Submit Delay
  const handleDelaySubmit = async () => {
    if (!activeModalBlock) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/tests/execution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delay",
          block_id: activeModalBlock.id,
          user_id: user?.id || 1,
          delay_reason: delayReason,
          delay_minutes: Number(delayDurationMinutes),
          notes: delayNotes,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to log delay");
      }

      notify({
        type: "WARNING",
        title: "Delay Logged & Schedule Cascaded",
        message: `${delayDurationMinutes} min delay recorded due to "${delayReason}". Downstream calendar shifts automatically.`,
      });

      setDelayModalOpen(false);
      setActiveModalBlock(null);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Log Delay Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Submit Mark Completed
  const handleCompleteSubmit = async () => {
    if (!activeModalBlock) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/tests/execution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          block_id: activeModalBlock.id,
          user_id: user?.id || 1,
          remark: completionRemark,
          measured_summary: measuredSummary.trim(),
          notes: completionNotes.trim(),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to complete test");
      }

      notify({
        type: "SUCCESS",
        title: "Test Completed",
        message: `Evaluation recorded with remark [${completionRemark}] for "${activeModalBlock.title}".`,
      });

      setCompleteModalOpen(false);
      setActiveModalBlock(null);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Completion Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Delete / Cancel Block
  const handleDeleteBlockSubmit = async () => {
    if (!activeModalBlock) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_block",
          block_id: activeModalBlock.id,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to cancel block");
      }

      notify({
        type: "WARNING",
        title: "Test Block Removed",
        message: `"${activeModalBlock.title}" was removed from the active queue and reverted to unscheduled.`,
      });

      setDeleteBlockModalOpen(false);
      setActiveModalBlock(null);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Action Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Allot Received Requisition to Chambers
  const handleAllotRequisition = async (requestId: number, requestNo: string) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "allot_all",
          request_id: requestId,
          technician_id: user?.id || 8,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to allot requisition");
      }

      notify({
        type: "SUCCESS",
        title: "Requisition Scheduled!",
        message: `All tests for ${requestNo} have been scheduled onto lab chambers. Ready for execution.`,
      });

      setScheduleReceivedModalOpen(false);
      fetchBlocks();
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Allotment Failed",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Action: Raise NCR
  const handleNcrSubmit = async () => {
    if (!activeModalBlock || !ncrTitle.trim()) {
      notify({
        type: "WARNING",
        title: "Description Required",
        message: "Please enter a defect title/description for this non-conformance.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/ncr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: activeModalBlock.request_id,
          test_item_id: activeModalBlock.request_item_id,
          title: ncrTitle.trim(),
          severity: ncrSeverity,
          description: ncrDescription.trim(),
          source: "DQA",
          logged_by: user?.id || 1,
        }),
      });

      notify({
        type: "SUCCESS",
        title: "NCR Raised Successfully",
        message: `Non-conformance report logged for "${activeModalBlock.title}". Forwarded to Quality Assurance.`,
      });

      setNcrModalOpen(false);
      setActiveModalBlock(null);
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Failed to Raise NCR",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // If role is unauthorized
  if (!isAuthorized) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Technician Workbench (My Tests)"
          description="Station test execution, real-time counters, delay logging and test control"
          breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "My Tests" }]}
        />
        <div className="p-8 rounded-xl border border-destructive/30 bg-destructive/5 text-center max-w-xl mx-auto space-y-4">
          <ShieldAlert className="h-12 w-12 text-destructive mx-auto" />
          <h2 className="text-lg font-bold text-foreground">Access Restricted</h2>
          <p className="text-sm text-muted-foreground">
            The Technician Workbench is exclusively reserved for <strong>Lab Technicians (TECH)</strong>, <strong>Lab Incharges (INC)</strong>, and <strong>Super Admins</strong>. Your current role is <strong>{effectiveRole}</strong>.
          </p>
          <div className="pt-2">
            <Link href="/">
              <Button variant="outline" size="sm">
                Return to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Tests</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {user?.full_name || "Technician"} · {effectiveRole === "TECH" ? "Operating Technician" : effectiveRole === "INC" ? "Lab Incharge (Full Control)" : "Super Admin"} · {activeLab?.lab_name || "DQA Testing Laboratory"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {receivedRequests.length > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setScheduleReceivedModalOpen(true)}
              className="gap-1.5 text-xs h-8 bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Plan Received Requests ({receivedRequests.length})</span>
            </Button>
          )}

          <Link href="/calendar">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8">
              <Calendar className="h-3.5 w-3.5" />
              <span>View Master Calendar</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Grid: Left Column (Running Now + Up Next) | Right Column (Today & Upcoming + Completed) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Running Now Card & Up Next Card */}
        <div className="lg:col-span-5 space-y-5">
          {/* RUNNING NOW / FEATURED TEST CARD */}
          <div
            className={`rounded-xl border shadow-sm p-5 transition-all bg-card ${
              isSelectedRunning
                ? "border-amber-400 dark:border-amber-600/70 ring-1 ring-amber-400/20"
                : isSelectedEnded
                ? "border-emerald-500/80 ring-1 ring-emerald-500/20"
                : "border-border"
            }`}
          >
            {runningOrActiveBlock ? (
              <div className="space-y-4">
                {/* Header Tag & Time Window */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                        isSelectedRunning
                          ? "text-amber-600 dark:text-amber-400"
                          : isSelectedEnded
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-primary"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelectedRunning
                            ? "bg-amber-500 animate-pulse"
                            : isSelectedEnded
                            ? "bg-emerald-500"
                            : "bg-primary"
                        }`}
                      />
                      {isSelectedRunning
                        ? "Running Now"
                        : isSelectedEnded
                        ? "Ended — Add Remark"
                        : runningOrActiveBlock.status === "delayed"
                        ? "Delayed — Ready to Start"
                        : "Currently Planned"}
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase font-mono px-2 py-0.5 rounded bg-muted">
                      {runningOrActiveBlock.facility_code || "Chamber"}
                    </span>
                  </div>

                  {/* Scheduled Window */}
                  <div className="text-xs font-semibold text-muted-foreground mt-2">
                    {new Date(runningOrActiveBlock.planned_start).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                    –
                    {new Date(runningOrActiveBlock.planned_end).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                    {" · "}
                    {runningOrActiveBlock.title}
                    {" · "}
                    {formatDurationMinutes(runningOrActiveBlock.total_duration_minutes || 420)}
                    {" · "}
                    {runningOrActiveBlock.facility_name || runningOrActiveBlock.facility_code}
                  </div>

                  {/* Big Test Title */}
                  <h2 className="text-xl font-bold tracking-tight text-foreground mt-1 leading-snug">
                    {runningOrActiveBlock.title}
                  </h2>

                  {/* Requisition & Model Reference */}
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                    {runningOrActiveBlock.request_no || "REQ #—"} · {runningOrActiveBlock.model_code || "Model"}{" "}
                    {runningOrActiveBlock.model_name ? `(${runningOrActiveBlock.model_name})` : ""} · {runningOrActiveBlock.facility_code}
                  </div>
                </div>

                {/* Live Timers Section */}
                <div className="pt-2 border-t border-border/60">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Elapsed
                      </div>
                      <div className="text-3xl font-extrabold font-mono tracking-tight text-foreground mt-0.5">
                        {timerData.elapsedStr}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          timerData.isOverrun ? "text-rose-600 dark:text-rose-400 font-bold" : "text-muted-foreground"
                        }`}
                      >
                        {timerData.isOverrun ? "Overrun" : "Remaining"}
                      </div>
                      <div
                        className={`text-3xl font-extrabold font-mono tracking-tight mt-0.5 ${
                          timerData.isOverrun
                            ? "text-rose-600 dark:text-rose-400 animate-pulse"
                            : "text-foreground"
                        }`}
                      >
                        {timerData.remainingStr}
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-muted rounded-full h-2 mt-3 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        timerData.isOverrun
                          ? "bg-rose-500"
                          : isSelectedEnded
                          ? "bg-emerald-500"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, timerData.percent))}%` }}
                    />
                  </div>
                </div>

                {/* Primary Action Button */}
                <div className="pt-1">
                  {isSelectedRunning && (
                    <Button
                      variant="outline"
                      size="lg"
                      disabled={submitting}
                      onClick={() => handleEndClick(runningOrActiveBlock)}
                      className="w-full h-11 border-rose-300 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 font-bold text-sm tracking-wider uppercase gap-2 cursor-pointer shadow-sm"
                    >
                      <Pause className="h-4 w-4" />
                      <span>END</span>
                    </Button>
                  )}

                  {isSelectedStartable && (
                    <Button
                      variant="default"
                      size="lg"
                      disabled={submitting}
                      onClick={() => handleStart(runningOrActiveBlock)}
                      className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm tracking-wider uppercase gap-2 cursor-pointer shadow-sm"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>START</span>
                    </Button>
                  )}

                  {isSelectedEnded && (
                    <Button
                      variant="default"
                      size="lg"
                      disabled={submitting}
                      onClick={() => {
                        setActiveModalBlock(runningOrActiveBlock);
                        setCompletionRemark("OK");
                        setMeasuredSummary("");
                        setCompletionNotes("");
                        setCompleteModalOpen(true);
                      }}
                      className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm tracking-wider uppercase gap-2 cursor-pointer shadow-sm"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>Mark Completed</span>
                    </Button>
                  )}
                </div>

                {/* Secondary Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      setActiveModalBlock(runningOrActiveBlock);
                      setDelayDurationMinutes(30);
                      setDelayReason("Power failure");
                      setDelayNotes("");
                      setDelayModalOpen(true);
                    }}
                    className="h-9 gap-1 text-xs font-semibold cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Log Delay</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      setActiveModalBlock(runningOrActiveBlock);
                      setNcrTitle(`Defect on ${runningOrActiveBlock.title}`);
                      setNcrSeverity("Major");
                      setNcrDescription("");
                      setNcrModalOpen(true);
                    }}
                    className="h-9 gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                  >
                    <AlertOctagon className="h-3.5 w-3.5" />
                    <span>Raise NCR</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      setActiveModalBlock(runningOrActiveBlock);
                      setDeleteBlockModalOpen(true);
                    }}
                    className="h-9 gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    title="Remove or cancel this test block"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </Button>
                </div>

                {/* Delays Summary Notice if Any Delays Logged */}
                {runningOrActiveBlock.delays && runningOrActiveBlock.delays.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-bold">Logged Delays: </span>
                    {runningOrActiveBlock.delays
                      .map((d: any) => `${d.delay_minutes} min ${d.delay_reason}`)
                      .join(", ")}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-muted-foreground text-xs space-y-2">
                <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto" />
                <div className="font-semibold text-foreground text-sm">All caught up!</div>
                <div>No active test currently queued for execution on your lines.</div>
                {receivedRequests.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setScheduleReceivedModalOpen(true)}
                    className="mt-2 text-xs"
                  >
                    Plan Received Requests ({receivedRequests.length})
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* UP NEXT CARD */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <h3 className="text-sm font-bold text-foreground">Up next</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-muted font-mono font-semibold text-muted-foreground">
                {upcomingBlocks.length} planned
              </span>
            </div>

            {upcomingBlocks.length > 0 ? (
              <div className="divide-y divide-border/60">
                {upcomingBlocks.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBlockId(b.id)}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-muted/40 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-foreground line-clamp-1">
                        {b.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {b.facility_code || "Chamber"} · {b.request_no || "REQ"}
                      </div>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <div className="text-xs font-mono font-medium text-foreground">
                        {new Date(b.planned_start).toLocaleDateString([], {
                          weekday: "short",
                          day: "numeric",
                        })}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {new Date(b.planned_start).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground py-3">No further tests planned on this station.</div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Today & Upcoming Table & Recently Completed Table */}
        <div className="lg:col-span-7 space-y-5">
          {/* TODAY & UPCOMING CARD */}
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Today &amp; upcoming</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Active testing work orders and scheduled chamber sequences
                  </p>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-primary/10 text-primary">
                  {todayAndUpcomingList.length}
                </span>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Input
                  placeholder="Search test, request no., model..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-7 text-xs flex-1 min-w-[160px] bg-background"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-7 px-2 border rounded bg-background text-xs text-foreground"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="planned">Planned</option>
                  <option value="inprogress">In Progress</option>
                  <option value="ended">Ended</option>
                  <option value="delayed">Delayed</option>
                </select>
                <select
                  value={facilityFilter}
                  onChange={(e) => setFacilityFilter(e.target.value)}
                  className="h-7 px-2 border rounded bg-background text-xs text-foreground"
                >
                  <option value="ALL">All Lines</option>
                  {facilityOptions.map((fc) => (
                    <option key={fc} value={fc}>
                      {fc}
                    </option>
                  ))}
                </select>
                {(searchQuery || statusFilter !== "ALL" || facilityFilter !== "ALL") && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("ALL");
                      setFacilityFilter("ALL");
                    }}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {todayAndUpcomingList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Planned</th>
                      <th className="py-2.5 px-3 text-left">Test</th>
                      <th className="py-2.5 px-3 text-left">Line</th>
                      <th className="py-2.5 px-3 text-left">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {todayAndUpcomingList.map((b) => {
                      const isSelected = selectedBlockId === b.id;
                      const isRowRunning =
                        b.status === "inprogress" ||
                        (b.status === "delayed" && b.actual_start && !b.actual_end);
                      const isRowEnded =
                        b.status === "ended" ||
                        (Boolean(b.actual_end) && b.status !== "completed");
                      const isRowStartable =
                        !isRowRunning && !isRowEnded && b.status !== "completed";

                      return (
                        <tr
                          key={b.id}
                          onClick={() => setSelectedBlockId(b.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelected ? "bg-primary/5 dark:bg-primary/10 font-medium" : "hover:bg-muted/30"
                          }`}
                        >
                          {/* Planned Schedule */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-semibold text-foreground font-mono">
                              {new Date(b.planned_start).toLocaleDateString([], {
                                weekday: "short",
                                day: "numeric",
                              })}
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {new Date(b.planned_start).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                              })}
                              {" → "}
                              {new Date(b.planned_end).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: false,
                              })}
                            </div>
                          </td>

                          {/* Test Details */}
                          <td className="py-3 px-3">
                            <div className="font-semibold text-foreground line-clamp-1">{b.title}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {b.request_no || "REQ #—"} · {b.model_code || "Model"}
                            </div>
                          </td>

                          {/* Line / Station */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-foreground">
                              {b.facility_code || "—"}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isRowRunning
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                  : isRowEnded
                                  ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isRowRunning
                                    ? "bg-amber-600 animate-pulse"
                                    : isRowEnded
                                    ? "bg-purple-600"
                                    : "bg-emerald-600"
                                }`}
                              />
                              {isRowRunning
                                ? "In progress"
                                : isRowEnded
                                ? "Ended — remark due"
                                : b.status === "delayed"
                                ? "Delayed"
                                : "Planned"}
                            </span>
                          </td>

                          {/* Quick Actions */}
                          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              {isRowStartable && (
                                <Button
                                  size="sm"
                                  disabled={submitting}
                                  onClick={() => handleStart(b)}
                                  className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                >
                                  START
                                </Button>
                              )}

                              {isRowRunning && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={submitting}
                                    onClick={() => handleEndClick(b)}
                                    className="h-7 px-2.5 text-xs border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold cursor-pointer"
                                  >
                                    END
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={submitting}
                                    onClick={() => {
                                      setActiveModalBlock(b);
                                      setDelayModalOpen(true);
                                    }}
                                    className="h-7 px-2 text-xs cursor-pointer"
                                  >
                                    Delay
                                  </Button>
                                </>
                              )}

                              {isRowEnded && (
                                <Button
                                  size="sm"
                                  disabled={submitting}
                                  onClick={() => {
                                    setActiveModalBlock(b);
                                    setCompletionRemark("OK");
                                    setMeasuredSummary("");
                                    setCompletionNotes("");
                                    setCompleteModalOpen(true);
                                  }}
                                  className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                >
                                  Mark completed
                                </Button>
                              )}

                              {/* Delete / Cancel button for any non-completed test */}
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={submitting}
                                onClick={() => {
                                  setActiveModalBlock(b);
                                  setDeleteBlockModalOpen(true);
                                }}
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600 cursor-pointer"
                                title="Remove test block"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                <div>No active tests scheduled.</div>
                {receivedRequests.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setScheduleReceivedModalOpen(true)}
                    className="text-xs cursor-pointer"
                  >
                    Schedule Received Requests ({receivedRequests.length})
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* RECENTLY COMPLETED CARD */}
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">Recently completed</h2>
                <p className="text-[11px] text-muted-foreground">
                  Finished test logs with technician observations and measured summary
                </p>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-muted text-muted-foreground">
                {completedList.length}
              </span>
            </div>

            {completedList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 text-left">Completed At</th>
                      <th className="py-2.5 px-3 text-left">Test</th>
                      <th className="py-2.5 px-3 text-left">Line</th>
                      <th className="py-2.5 px-3 text-left">Observation</th>
                      <th className="py-2.5 px-3 text-left">Measured Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {completedList.map((b) => (
                      <tr key={b.id} className="hover:bg-muted/30">
                        <td className="py-2.5 px-3 whitespace-nowrap text-muted-foreground font-mono">
                          {b.actual_end
                            ? new Date(b.actual_end).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-foreground line-clamp-1">{b.title}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {b.request_no} · {b.model_code}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted">
                            {b.facility_code}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                              b.technician_remark === "OK"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : b.technician_remark === "NG"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {b.technician_remark || "Completed"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground font-mono">
                          {b.measured_summary || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No completed test records found yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: PLAN RECEIVED REQUISITIONS MODAL */}
      {scheduleReceivedModalOpen && (
        <AppDialog
          open={scheduleReceivedModalOpen}
          onOpenChange={setScheduleReceivedModalOpen}
          title="Plan & Schedule Received Requisitions"
          description="Received requests ready for chamber placement. Allot all tests into earliest free calendar slots."
          size="lg"
        >
          <div className="space-y-4 pt-2">
            {receivedRequests.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No unscheduled received requests currently awaiting planning.
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {receivedRequests.map((req) => (
                  <div key={req.request_id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-xs text-foreground font-mono">
                        {req.request_no}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {req.model_code} · {req.model_name || "Product Model"} ({req.items.length} tests)
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-1">
                        {req.items.map((it: any) => it.test_name).join(" · ")}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleAllotRequisition(req.request_id, req.request_no)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs gap-1.5 shrink-0 cursor-pointer"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      <span>Allot &amp; Schedule</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </AppDialog>
      )}

      {/* MODAL: LOG DELAY MODAL */}
      {delayModalOpen && activeModalBlock && (
        <AppDialog
          open={delayModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setDelayModalOpen(false);
              setActiveModalBlock(null);
            }
          }}
          title={`Log Delay · ${activeModalBlock.title}`}
          description={`Log unforeseen downtime or delays during execution. Downstream test sequence for station ${activeModalBlock.facility_code} will cascade automatically.`}
          size="md"
          primaryActionLabel="Log Delay & Re-plan"
          isLoading={submitting}
          onPrimaryAction={handleDelaySubmit}
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-foreground">
                Delay Duration (Minutes) <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min="1"
                value={delayDurationMinutes}
                onChange={(e) => setDelayDurationMinutes(Math.max(1, Number(e.target.value)))}
                className="mt-1 h-8 text-xs font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Standard Delay Reason <span className="text-destructive">*</span>
              </label>
              <select
                value={delayReason}
                onChange={(e) => setDelayReason(e.target.value)}
                className="mt-1 w-full h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground"
              >
                {DELAY_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Incident Details / Notes
              </label>
              <Textarea
                rows={3}
                placeholder="Describe what occurred (e.g. power cut, chamber temperature deviation)..."
                value={delayNotes}
                onChange={(e) => setDelayNotes(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
              <span className="font-bold">Impact preview: </span>
              This will shift all subsequent scheduled tests on chamber line{" "}
              <strong>{activeModalBlock.facility_code}</strong> by{" "}
              <strong>{delayDurationMinutes} minutes</strong>.
            </div>
          </div>
        </AppDialog>
      )}

      {/* MODAL: END TEST WITH OVERRUN CONFIRMATION */}
      {endWithDelayModalOpen && activeModalBlock && (
        <AppDialog
          open={endWithDelayModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setEndWithDelayModalOpen(false);
              setActiveModalBlock(null);
            }
          }}
          title={`Delay Detected · ${activeModalBlock.title}`}
          description={`This test overrun its planned end window. A justification reason is mandatory to conclude execution.`}
          size="md"
          primaryActionLabel="Submit Reason & END"
          primaryActionVariant="destructive"
          isLoading={submitting}
          onPrimaryAction={() =>
            executeEndTest(activeModalBlock, {
              reason: delayReason,
              minutes: delayDurationMinutes,
              notes: delayNotes,
            })
          }
        >
          <div className="space-y-4 pt-2">
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Overrun of {delayDurationMinutes} minutes detected.</strong> Planned end was{" "}
                {new Date(activeModalBlock.planned_end).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
                . A delay reason must be logged in the audit trail.
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Delay Reason <span className="text-destructive">*</span>
              </label>
              <select
                value={delayReason}
                onChange={(e) => setDelayReason(e.target.value)}
                className="mt-1 w-full h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground"
              >
                {DELAY_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Incident Details</label>
              <Textarea
                rows={2}
                placeholder="Reason for delayed completion..."
                value={delayNotes}
                onChange={(e) => setDelayNotes(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>
          </div>
        </AppDialog>
      )}

      {/* MODAL: MARK COMPLETED MODAL */}
      {completeModalOpen && activeModalBlock && (
        <AppDialog
          open={completeModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setCompleteModalOpen(false);
              setActiveModalBlock(null);
            }
          }}
          title={`Mark Completed · ${activeModalBlock.title}`}
          description="Log technician observation result (OK / NG) and measured summary data."
          size="md"
          primaryActionLabel="Confirm Completion"
          isLoading={submitting}
          onPrimaryAction={handleCompleteSubmit}
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1.5">
                Technician Observation <span className="text-destructive">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCompletionRemark("OK")}
                  className={`p-3 rounded-lg border text-left flex items-center justify-between transition-colors cursor-pointer ${
                    completionRemark === "OK"
                      ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs">OK (Pass)</div>
                    <div className="text-[11px] text-muted-foreground">Within specification limits</div>
                  </div>
                  {completionRemark === "OK" && <Check className="h-4 w-4 text-emerald-600" />}
                </button>

                <button
                  type="button"
                  onClick={() => setCompletionRemark("NG")}
                  className={`p-3 rounded-lg border text-left flex items-center justify-between transition-colors cursor-pointer ${
                    completionRemark === "NG"
                      ? "border-rose-600 bg-rose-50/50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs">NG (Fail / Deviation)</div>
                    <div className="text-[11px] text-muted-foreground">Failure or non-conformance</div>
                  </div>
                  {completionRemark === "NG" && <X className="h-4 w-4 text-rose-600" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Measured Summary / Reading Value
              </label>
              <Input
                placeholder="e.g. 5385 W, Stable at 24.2°C, Trip @ 3:40..."
                value={measuredSummary}
                onChange={(e) => setMeasuredSummary(e.target.value)}
                className="mt-1 h-8 text-xs font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Technician Notes &amp; Observations
              </label>
              <Textarea
                rows={3}
                placeholder="Enter observations, chamber conditions, or test notes..."
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>
          </div>
        </AppDialog>
      )}

      {/* MODAL: DELETE / CANCEL BLOCK CONFIRMATION */}
      {deleteBlockModalOpen && activeModalBlock && (
        <ConfirmDialog
          open={deleteBlockModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteBlockModalOpen(false);
              setActiveModalBlock(null);
            }
          }}
          title={`Cancel / Remove Test · ${activeModalBlock.title}`}
          message={`Are you sure you want to remove this test block from the active queue? It will be cancelled and reverted to unscheduled.`}
          confirmLabel="Confirm Remove"
          variant="destructive"
          isLoading={submitting}
          onConfirm={handleDeleteBlockSubmit}
        />
      )}

      {/* MODAL: RAISE NCR MODAL */}
      {ncrModalOpen && activeModalBlock && (
        <AppDialog
          open={ncrModalOpen}
          onOpenChange={(open) => {
            if (!open) {
              setNcrModalOpen(false);
              setActiveModalBlock(null);
            }
          }}
          title={`Raise NCR Defect · ${activeModalBlock.title}`}
          description={`Log non-conformance for requisition ${activeModalBlock.request_no}.`}
          size="md"
          primaryActionLabel="Submit NCR Defect"
          primaryActionVariant="destructive"
          isLoading={submitting}
          onPrimaryAction={handleNcrSubmit}
        >
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-foreground">
                Defect Title <span className="text-destructive">*</span>
              </label>
              <Input
                value={ncrTitle}
                onChange={(e) => setNcrTitle(e.target.value)}
                placeholder="e.g. Compressor trip at 195V / OLP failure..."
                className="mt-1 h-8 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Severity</label>
              <select
                value={ncrSeverity}
                onChange={(e) => setNcrSeverity(e.target.value as any)}
                className="mt-1 w-full h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground"
              >
                <option value="Critical">Critical</option>
                <option value="Major">Major</option>
                <option value="Minor">Minor</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">Detailed Description</label>
              <Textarea
                rows={3}
                value={ncrDescription}
                onChange={(e) => setNcrDescription(e.target.value)}
                placeholder="Provide physical or operational defect symptoms observed during testing..."
                className="mt-1 text-xs"
              />
            </div>
          </div>
        </AppDialog>
      )}
    </div>
  );
}
