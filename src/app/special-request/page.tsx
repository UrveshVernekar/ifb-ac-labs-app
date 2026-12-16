"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { SpecialReviewDialog } from "@/components/special-requests/special-review-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Calendar, CheckCircle2, Clock, Info, Paperclip } from "lucide-react";

const SPECIAL_TYPES = [
  "Maintenance",
  "Calibration",
  "Breakdown",
  "Weekly maintenance",
  "Power/Water shutdown",
  "Sunday off",
  "Yearly maintenance",
  "Add test / Modify tests (urgent)",
];

function toLocalDateTimeInput(d: Date): string {
  const ist = new Date(d.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

function formatWindow(start?: string, end?: string): string {
  if (!start || !end) return "—";
  const fmt = (v: string) => {
    const d = new Date(v);
    if (isNaN(d.getTime())) return v;
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function SpecialRequestPage() {
  const router = useRouter();
  const { user, activeLab, effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [specials, setSpecials] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [rdApprovers, setRdApprovers] = useState<any[]>([]);
  const [activeRequests, setActiveRequests] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [spType, setSpType] = useState("Maintenance");
  const [spLane, setSpLane] = useState<string>("");
  const [spStart, setSpStart] = useState("");
  const [spEnd, setSpEnd] = useState("");
  const [spDurationHrs, setSpDurationHrs] = useState("4");
  const [spReason, setSpReason] = useState("");
  const [spUrgency, setSpUrgency] = useState("Normal");
  const [spRdApproverId, setSpRdApproverId] = useState("");
  const [spLinkedReqId, setSpLinkedReqId] = useState("");
  const [spLinkedTestIds, setSpLinkedTestIds] = useState<number[]>([]);
  const [spFiles, setSpFiles] = useState<File[]>([]);

  // Review / Place Modal
  const [reviewTarget, setReviewTarget] = useState<{ id: number; mode: "review" | "place" | "view" } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const [spRes, facRes, rdRes, reqRes, testRes] = await Promise.all([
        fetch(`/api/special-requests?labId=${labId}`),
        fetch(`/api/facilities?labId=${labId}`),
        fetch(`/api/users/rd`),
        fetch(`/api/requests?labId=${labId}`),
        fetch(`/api/tests?labId=${labId}`),
      ]);
      if (spRes.ok) setSpecials(await spRes.json());
      if (facRes.ok) {
        const facs = await facRes.json();
        setFacilities(facs);
        if (facs.length > 0 && !spLane) setSpLane(String(facs[0].id));
      }
      if (rdRes.ok) {
        const rds = await rdRes.json();
        setRdApprovers(rds);
        if (rds.length > 0 && !spRdApproverId) setSpRdApproverId(String(rds[0].id));
      }
      if (reqRes.ok) {
        const reqs = await reqRes.json();
        setActiveRequests(
          reqs.filter((r: any) => ["RECEIVED", "SCHEDULED", "IN_TESTING"].includes(r.state))
        );
      }
      if (testRes.ok) setTests(await testRes.json());
    } catch (err) {
      console.error("Failed to load special requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeLab]);

  const openNewModal = () => {
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    start.setMinutes(0, 0, 0);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    setSpType("Maintenance");
    setSpStart(toLocalDateTimeInput(start));
    setSpEnd(toLocalDateTimeInput(end));
    setSpDurationHrs("4");
    setSpReason("");
    setSpUrgency("Normal");
    setSpLinkedReqId("");
    setSpLinkedTestIds([]);
    setSpFiles([]);
    if (facilities.length > 0) setSpLane(String(facilities[0].id));
    setIsNewOpen(true);
  };

  const handleStartOrDurationChange = (nextStart: string, nextDur: string) => {
    setSpStart(nextStart);
    setSpDurationHrs(nextDur);
    const hrs = Number(nextDur);
    if (nextStart && Number.isFinite(hrs) && hrs > 0) {
      const startMs = new Date(nextStart).getTime();
      if (!isNaN(startMs)) {
        const endDate = new Date(startMs + hrs * 3600 * 1000);
        const y = endDate.getFullYear();
        const m = String(endDate.getMonth() + 1).padStart(2, "0");
        const d = String(endDate.getDate()).padStart(2, "0");
        const hh = String(endDate.getHours()).padStart(2, "0");
        const mm = String(endDate.getMinutes()).padStart(2, "0");
        setSpEnd(`${y}-${m}-${d}T${hh}:${mm}`);
      }
    }
  };

  const handleEndChange = (nextEnd: string) => {
    setSpEnd(nextEnd);
    if (spStart && nextEnd) {
      const diffHrs = (new Date(nextEnd).getTime() - new Date(spStart).getTime()) / 3600000;
      if (diffHrs > 0) setSpDurationHrs(diffHrs.toFixed(2));
    }
  };

  const laneOptions = React.useMemo(() => {
    const opts = facilities.map((f) => ({
      value: String(f.id),
      label: f.facility_name || f.facility_code,
    }));
    const hcIds = facilities
      .filter((f) => String(f.facility_code || "").startsWith("H"))
      .map((f) => f.id);
    if (hcIds.length > 1) {
      opts.push({ value: hcIds.join(","), label: "H&C · both lines" });
    }
    if (facilities.length > 1) {
      opts.push({ value: facilities.map((f) => f.id).join(","), label: "All labs" });
    }
    return opts;
  }, [facilities]);

  const handleSubmit = async () => {
    if (!spType || !spLane || !spStart || !spEnd || !spReason.trim()) {
      notify({
        type: "WARNING",
        title: "Missing Fields",
        message: "Please fill in Type, Lab / Line, Start, End, and Reason.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/special-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lab_id: activeLab?.id || 1,
          user_id: user?.id || 1,
          request_type: spType,
          facility_ids: spLane.split(",").map(Number),
          start_time: spStart,
          end_time: spEnd,
          reason: spReason.trim(),
          urgency: spUrgency,
          rd_approver_id: spRdApproverId ? Number(spRdApproverId) : null,
          linked_request_id: spType.startsWith("Add test") && spLinkedReqId ? Number(spLinkedReqId) : null,
          linked_test_ids: spType.startsWith("Add test") ? spLinkedTestIds : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to submit special request");

      if (spFiles.length > 0 && json.id) {
        const fd = new FormData();
        spFiles.forEach((f) => fd.append("files", f));
        await fetch(`/api/special-requests/${json.id}/attachments`, {
          method: "POST",
          body: fd,
        });
      }

      notify({
        type: "SUCCESS",
        title: "Special Request Submitted",
        message: `${json.special_no} submitted to QA HOD and R&D Engineer for approval.`,
      });
      setIsNewOpen(false);
      loadData();
    } catch (err: any) {
      notify({ type: "ERROR", title: "Submission Failed", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = specials.filter((s) => s.state === "PENDING").length;
  const approvedCount = specials.filter((s) => s.state === "APPROVED").length;
  const placedCount = specials.filter((s) => s.state === "PLACED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Special Test Requests"
        description="Maintenance, calibration, breakdown, shutdowns and urgent test insertions · approval by QA HOD + R&D, placed by Incharge"
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Special Requests" }]}
        actions={
          <Button size="sm" onClick={openNewModal} className="gap-1.5 text-xs cursor-pointer">
            <Plus className="h-3.5 w-3.5" />
            New special request
          </Button>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium">Pending approval</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</div>
            </div>
            <Clock className="h-5 w-5 text-amber-500" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium">Approved — to place</div>
              <div className="text-2xl font-bold text-blue-600 mt-1">{approvedCount}</div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-blue-500" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium">On calendar</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{placedCount}</div>
            </div>
            <Calendar className="h-5 w-5 text-emerald-500" />
          </CardContent>
        </Card>
      </div>

      {/* Special Requests Table */}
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
                <th className="py-3 px-4 text-right font-semibold">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    Loading special requests...
                  </td>
                </tr>
              ) : specials.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted-foreground">
                    No special requests found. Click &ldquo;New special request&rdquo; to raise one.
                  </td>
                </tr>
              ) : (
                specials.map((s) => {
                  const canUserApprove =
                    s.state === "PENDING" &&
                    (s.approvals || []).some(
                      (a: any) =>
                        a.decision === "pending" &&
                        (effectiveRole === "SUPER_ADMIN" ||
                          (a.role_code === effectiveRole &&
                            (a.role_code !== "RD" ||
                              !s.rd_approver_id ||
                              Number(s.rd_approver_id) === Number(user?.id))))
                    );
                  const canPlace =
                    s.state === "APPROVED" &&
                    (effectiveRole === "INC" || effectiveRole === "SUPER_ADMIN");

                  return (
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
                                  : a.decision === "pending"
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                    : "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                              }`}
                            >
                              {a.decision === "approved" ? "✓" : a.decision === "pending" ? "⏳" : "✕"}{" "}
                              {a.role_code === "HOD" ? "QA HOD" : "R&D"}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{s.facility_label || s.facility_name}</td>
                      <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                        {formatWindow(s.start_time, s.end_time)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={s.urgency === "Normal" ? "secondary" : "destructive"}
                          className="text-[10px]"
                        >
                          {s.urgency}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{s.created_by_name || "User"}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={
                            s.state === "PLACED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]"
                              : s.state === "APPROVED"
                                ? "bg-blue-50 text-blue-700 border-blue-200 text-[10px]"
                                : s.state === "PENDING"
                                  ? "bg-amber-50 text-amber-700 border-amber-200 text-[10px]"
                                  : "bg-rose-50 text-rose-700 border-rose-200 text-[10px]"
                          }
                        >
                          {s.state === "PENDING"
                            ? "Pending approval"
                            : s.state === "APPROVED"
                              ? "Approved — to place"
                              : s.state === "PLACED"
                                ? "On calendar"
                                : s.state}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {canUserApprove && (
                          <Button
                            size="sm"
                            className="h-7 px-2.5 text-xs cursor-pointer"
                            onClick={() => setReviewTarget({ id: s.id, mode: "review" })}
                          >
                            Review
                          </Button>
                        )}
                        {canPlace && (
                          <Button
                            size="sm"
                            className="h-7 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            onClick={() => setReviewTarget({ id: s.id, mode: "place" })}
                          >
                            Place on calendar
                          </Button>
                        )}
                        {s.state === "PLACED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs cursor-pointer"
                            onClick={() => router.push("/calendar")}
                          >
                            Show
                          </Button>
                        )}
                        {!canUserApprove && !canPlace && s.state !== "PLACED" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2.5 text-xs cursor-pointer"
                            onClick={() => setReviewTarget({ id: s.id, mode: "view" })}
                          >
                            View
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* New Special Request Dialog */}
      <AppDialog
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        title="Special Test Request"
        description="Raise a maintenance, calibration, breakdown, shutdown, or urgent test insertion request."
        size="lg"
        primaryActionLabel="Submit for approval"
        primaryActionDisabled={submitting}
        isLoading={submitting}
        onPrimaryAction={handleSubmit}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium">
                Type <span className="text-rose-500">*</span>
              </label>
              <Select value={spType} onValueChange={(v) => setSpType(v || "Maintenance")}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SPECIAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="font-medium">
                Lab / line <span className="text-rose-500">*</span>
              </label>
              <Select value={spLane} onValueChange={(v) => setSpLane(v || "")}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select lab / line" />
                </SelectTrigger>
                <SelectContent>
                  {laneOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium">
                Start <span className="text-rose-500">*</span>
              </label>
              <Input
                type="datetime-local"
                value={spStart}
                onChange={(e) => handleStartOrDurationChange(e.target.value, spDurationHrs)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium">End</label>
              <Input
                type="datetime-local"
                value={spEnd}
                onChange={(e) => handleEndChange(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium">...or duration (h)</label>
              <Input
                type="number"
                min={0.25}
                step={0.25}
                value={spDurationHrs}
                onChange={(e) => handleStartOrDurationChange(spStart, e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {spType.startsWith("Add test") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border p-3 bg-muted/20">
              <div className="space-y-1.5">
                <label className="font-medium">Linked Request</label>
                <Select value={spLinkedReqId} onValueChange={(v) => setSpLinkedReqId(v || "")}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select active request" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeRequests.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.request_no} · {r.model_code || "AR"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">Test(s) to add / re-run urgently</label>
                <div className="max-h-28 overflow-y-auto rounded border bg-background p-2 space-y-1">
                  {tests.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={spLinkedTestIds.includes(t.id)}
                        onChange={(e) => {
                          setSpLinkedTestIds((prev) =>
                            e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)
                          );
                        }}
                      />
                      <span>
                        {t.test_code} · {t.test_name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="font-medium">
                Reason <span className="text-rose-500">*</span>
              </label>
              <Textarea
                value={spReason}
                onChange={(e) => setSpReason(e.target.value)}
                rows={2}
                placeholder="Describe reason for maintenance, shutdown, or urgent test..."
                className="text-xs"
              />
            </div>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="font-medium">Urgency</label>
                <Select value={spUrgency} onValueChange={(v) => setSpUrgency(v || "Normal")}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="font-medium">R&D Approver</label>
                <Select value={spRdApproverId} onValueChange={(v) => setSpRdApproverId(v || "")}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select R&D Engineer" />
                  </SelectTrigger>
                  <SelectContent>
                    {rdApprovers.map((rd) => (
                      <SelectItem key={rd.id} value={String(rd.id)}>
                        {rd.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5" /> Attachments
            </label>
            <Input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setSpFiles(Array.from(e.target.files || []))}
              className="h-9 text-xs file:mr-2 file:text-xs"
            />
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50/80 dark:border-blue-900 dark:bg-blue-950/40 p-3 flex items-center gap-2 text-blue-800 dark:text-blue-200">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              Flow: submit → QA HOD + R&D Engineer approve → Incharge places it on the master calendar (with Lock option).
            </span>
          </div>
        </div>
      </AppDialog>

      <SpecialReviewDialog
        specialId={reviewTarget?.id || null}
        mode={reviewTarget?.mode || "view"}
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        onSuccess={loadData}
      />
    </div>
  );
}
