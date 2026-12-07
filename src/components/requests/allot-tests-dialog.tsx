"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNotification } from "@/hooks/use-notification";
import { parseIstDate, toIstSqlDatetime } from "@/lib/date";
import { RequestDetail } from "@/types";
import {
  Calendar,
  Check,
  AlertTriangle,
  Clock,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Users,
  Layers,
  ChevronRight,
  Sparkles,
} from "lucide-react";

interface AllotTestsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  request: RequestDetail;
  onSuccess: () => void;
}

interface TestExtraTime {
  test: number;
  install: number;
  conditioning: number;
  buffer: number;
  other: number;
  otherReason: string;
}

interface ItemAllotState {
  item_id: number;
  test_name: string;
  test_code?: string;
  default_lab: "K" | "H";
  selected: boolean;
  lab: "K" | "H";
  line: "H1" | "H2" | "P";
  mode: "auto" | "manual";
  manual_start: string; // ISO string
  technician_id: number;
  extra: TestExtraTime;
}

interface ExistingBlock {
  id: number;
  facility_id: number;
  facility_code: string;
  title: string;
  planned_start: string;
  planned_end: string;
  status: string;
}

const DEFAULT_TECHS = [
  { id: 8, name: "Rohan Parab", role: "TECH", defaultLab: "K" },
  { id: 9, name: "Vishal Naik", role: "TECH", defaultLab: "H" },
  { id: 10, name: "Sagar Kerkar", role: "TECH", defaultLab: "H" },
];

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function formatSlotDisplay(start: Date, end: Date): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  const dayName = days[start.getDay()];
  const dateNum = start.getDate();
  const monthName = months[start.getMonth()];
  const startHours = pad(start.getHours());
  const startMins = pad(start.getMinutes());

  const endHours = pad(end.getHours());
  const endMins = pad(end.getMinutes());

  return `${dayName} ${dateNum} ${monthName} ${startHours}:${startMins}–${endHours}:${endMins}`;
}

function toLocalDatetimeInput(date: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function toLocalSqlDatetime(date: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

export function AllotTestsDialog({
  isOpen,
  onClose,
  request,
  onSuccess,
}: AllotTestsDialogProps) {
  const { notify } = useNotification();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [items, setItems] = useState<ItemAllotState[]>([]);
  const [existingBlocks, setExistingBlocks] = useState<ExistingBlock[]>([]);
  const [techList, setTechList] = useState(DEFAULT_TECHS);
  const [step2Index, setStep2Index] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize items from unscheduled request items
  useEffect(() => {
    if (!isOpen || !request) return;

    const unscheduled = request.items.filter(
      (item) => item.status === "unscheduled"
    );

    // Initial base date: now rounded up to next 30 min
    const now = new Date();
    const rem = 30 - (now.getMinutes() % 30);
    now.setMinutes(now.getMinutes() + (rem === 30 ? 0 : rem), 0, 0);

    const initialItems: ItemAllotState[] = unscheduled.map((item) => {
      // Determine default lab based on test name or category
      const isCalorimeter =
        item.test_name.toLowerCase().includes("capacity") &&
        !item.test_name.toLowerCase().includes("ambient") &&
        !item.test_name.toLowerCase().includes("cover");

      const defLab: "K" | "H" = isCalorimeter ? "K" : "H";
      const techId = defLab === "K" ? 8 : 9;

      const runMin = item.run_minutes || 210;
      const instMin = item.install_minutes || 60;
      const condMin = item.condition_minutes || 60;
      const bufMin = item.buffer_minutes || 30;

      return {
        item_id: item.id,
        test_name: item.test_name,
        test_code: item.test_code,
        default_lab: defLab,
        selected: true,
        lab: defLab,
        line: "H1",
        mode: "auto",
        manual_start: toLocalDatetimeInput(now),
        technician_id: techId,
        extra: {
          test: runMin,
          install: instMin,
          conditioning: condMin,
          buffer: bufMin,
          other: 0,
          otherReason: "",
        },
      };
    });

    setItems(initialItems);
    setStep(1);
    setStep2Index(0);

    // Fetch existing calendar blocks for collision check and auto slot determination
    fetch("/api/calendar?labId=1")
      .then((res) => res.json())
      .then((data) => {
        if (data.blocks) {
          setExistingBlocks(
            data.blocks.map((b: any) => ({
              id: b.id,
              facility_id: b.facility_id,
              facility_code: b.facility_code,
              title: b.title,
              planned_start: b.planned_start,
              planned_end: b.planned_end,
              status: b.status,
            }))
          );
        }
        if (data.technicians && data.technicians.length > 0) {
          setTechList(
            data.technicians.map((t: any) => ({
              id: t.id,
              name: t.name,
              role: t.role_code,
              defaultLab: t.id === 8 ? "K" : "H",
            }))
          );
        }
      })
      .catch((err) => console.error("Error fetching calendar data:", err));
  }, [isOpen, request]);

  const selectedItems = useMemo(() => items.filter((it) => it.selected), [items]);

  const activeBatchLab = useMemo(() => {
    if (selectedItems.length === 0) return null;
    if (selectedItems.every((it) => it.lab === "K")) return "K";
    if (selectedItems.every((it) => it.lab === "H")) return "H";
    return null;
  }, [selectedItems]);

  const activeBatchLine = useMemo(() => {
    if (selectedItems.length === 0) return null;
    if (selectedItems.every((it) => it.lab === "H" && it.line === "H1")) return "H1";
    if (selectedItems.every((it) => it.lab === "H" && it.line === "H2")) return "H2";
    if (selectedItems.every((it) => it.lab === "H" && it.line === "P")) return "P";
    return null;
  }, [selectedItems]);

  const activeBatchMode = useMemo(() => {
    if (selectedItems.length === 0) return null;
    if (selectedItems.every((it) => it.mode === "manual")) return "manual";
    if (selectedItems.every((it) => it.mode === "auto")) return "auto";
    return null;
  }, [selectedItems]);

  // Calculate slots and check for conflicts
  const evaluatedSlots = useMemo(() => {
    // Map of facility target IDs: K -> [1], H1 -> [2], H2 -> [3], P -> [2, 3]
    const getFacIds = (lab: "K" | "H", line: "H1" | "H2" | "P"): number[] => {
      if (lab === "K") return [1];
      if (line === "H1") return [2];
      if (line === "H2") return [3];
      return [2, 3];
    };

    // Track occupied intervals per facility starting from existing planned blocks
    const facOccupied: Record<number, Array<{ start: Date; end: Date; title: string }>> = {
      1: [],
      2: [],
      3: [],
    };

    existingBlocks.forEach((b) => {
      if (["completed", "cancelled"].includes(b.status)) return;
      const s = parseIstDate(b.planned_start);
      const e = parseIstDate(b.planned_end);
      if (isNaN(s.getTime()) || isNaN(e.getTime())) return;
      if (facOccupied[b.facility_id]) {
        facOccupied[b.facility_id].push({ start: s, end: e, title: b.title });
      }
    });

    const nowBase = new Date();
    const rem = 30 - (nowBase.getMinutes() % 30);
    nowBase.setMinutes(nowBase.getMinutes() + (rem === 30 ? 0 : rem), 0, 0);

    const results: Record<
      number,
      {
        start: Date;
        end: Date;
        totalMin: number;
        hasCollision: boolean;
        conflictReason?: string;
        suggestedStart?: Date;
      }
    > = {};

    items.forEach((it) => {
      if (!it.selected) return;

      const facIds = getFacIds(it.lab, it.line);
      const totalMin =
        it.extra.test +
        it.extra.install +
        it.extra.conditioning +
        it.extra.buffer +
        it.extra.other;
      const durMs = totalMin * 60 * 1000;

      let startDt: Date;
      let hasCollision = false;
      let conflictReason: string | undefined;
      let suggestedStart: Date | undefined;

      if (it.mode === "auto") {
        // Find earliest vacant slot >= nowBase across all required facilities
        const combinedOcc = facIds
          .flatMap((fid) => facOccupied[fid] || [])
          .sort((a, b) => a.start.getTime() - b.start.getTime());

        let candidateStart = new Date(nowBase);
        let moved = true;
        while (moved) {
          moved = false;
          const candidateEnd = new Date(candidateStart.getTime() + durMs);
          for (const intv of combinedOcc) {
            if (candidateStart < intv.end && candidateEnd > intv.start) {
              candidateStart = new Date(intv.end.getTime() + 15 * 60 * 1000);
              moved = true;
              break;
            }
          }
        }

        startDt = candidateStart;
      } else {
        // Manual mode
        startDt = it.manual_start ? new Date(it.manual_start) : new Date(nowBase);
        const endCandidate = new Date(startDt.getTime() + durMs);

        // Check collision on target facilities
        for (const fid of facIds) {
          const occ = facOccupied[fid] || [];
          for (const intv of occ) {
            if (startDt < intv.end && endCandidate > intv.start) {
              hasCollision = true;
              conflictReason = `Collides with “${intv.title}” on ${fid === 1 ? "Kinte" : fid === 2 ? "H&C Line 1" : "H&C Line 2"
                }`;
              suggestedStart = new Date(intv.end.getTime() + 15 * 60 * 1000);
              break;
            }
          }
          if (hasCollision) break;
        }
      }

      const endDt = new Date(startDt.getTime() + durMs);

      // Book this slot into our occupied intervals so subsequent AUTO tests queue after this one
      facIds.forEach((fid) => {
        if (!facOccupied[fid]) facOccupied[fid] = [];
        facOccupied[fid].push({
          start: startDt,
          end: endDt,
          title: it.test_name,
        });
      });

      results[it.item_id] = {
        start: startDt,
        end: endDt,
        totalMin,
        hasCollision,
        conflictReason,
        suggestedStart,
      };
    });

    return results;
  }, [items, existingBlocks]);

  // Batch actions on selected tests
  const handleBatchLab = (lab: "K" | "H") => {
    setItems((prev) =>
      prev.map((it) =>
        it.selected
          ? {
            ...it,
            lab,
            technician_id: lab === "K" ? 8 : 9,
          }
          : it
      )
    );
  };

  const handleBatchLine = (line: "H1" | "H2" | "P") => {
    setItems((prev) =>
      prev.map((it) =>
        it.selected
          ? {
            ...it,
            lab: "H",
            line,
          }
          : it
      )
    );
  };

  const handleBatchMode = (mode: "auto" | "manual") => {
    setItems((prev) =>
      prev.map((it) =>
        it.selected
          ? {
            ...it,
            mode,
          }
          : it
      )
    );
  };

  const handleToggleSelectAll = (checked: boolean) => {
    setItems((prev) => prev.map((it) => ({ ...it, selected: checked })));
  };

  const handleToggleItem = (itemId: number, checked: boolean) => {
    setItems((prev) =>
      prev.map((it) => (it.item_id === itemId ? { ...it, selected: checked } : it))
    );
  };

  const handleItemFieldChange = (
    itemId: number,
    field: keyof ItemAllotState,
    value: any
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.item_id !== itemId) return it;
        const updated = { ...it, [field]: value };
        if (field === "lab") {
          updated.technician_id = value === "K" ? 8 : 9;
        }
        return updated;
      })
    );
  };

  const handleExtraTimeChange = (
    itemId: number,
    key: keyof TestExtraTime,
    val: any
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.item_id !== itemId) return it;
        return {
          ...it,
          extra: {
            ...it.extra,
            [key]: key === "otherReason" ? val : Math.max(0, Number(val) || 0),
          },
        };
      })
    );
  };

  // Final Allotment Submission
  const handleConfirmAllotment = async (push: boolean = false) => {
    if (selectedItems.length === 0) {
      notify("WARNING", "No Tests Selected", "Please select at least one test to allot.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payloadItems = selectedItems.map((it) => {
        const slot = evaluatedSlots[it.item_id];
        return {
          item_id: it.item_id,
          facility_code: it.lab === "K" ? "K" : it.line,
          facility_id: it.lab === "K" ? 1 : it.line === "H1" ? 2 : it.line === "H2" ? 3 : 2,
          planned_start: slot ? toIstSqlDatetime(slot.start) : toIstSqlDatetime(new Date()),
          planned_end: slot ? toIstSqlDatetime(slot.end) : toIstSqlDatetime(new Date()),
          technician_id: it.technician_id,
          scheduling_mode: it.mode,
          extra: it.extra,
        };
      });

      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "allot_custom",
          request_id: request.id,
          items: payloadItems,
          push,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to allot tests");
      }

      notify(
        "SUCCESS",
        "Master Calendar Updated",
        `Successfully allotted ${selectedItems.length} test(s) to laboratory test bays.`
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      notify("ERROR", "Allotment Failed", err.message || "An error occurred while scheduling.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentStep2Item = selectedItems[step2Index] || selectedItems[0];
  const anyCollisions = selectedItems.some((it) => evaluatedSlots[it.item_id]?.hasCollision);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full max-w-[92vw] sm:max-w-[88vw] md:max-w-3xl lg:max-w-4xl xl:max-w-5xl 2xl:max-w-6xl p-0 overflow-hidden bg-background border shadow-2xl rounded-xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 pr-12 border-b bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <DialogTitle className="text-base font-bold text-foreground font-mono flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Allot tests · {request.request_no}
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {request.model_name} ({request.model_code}) · {selectedItems.length} unscheduled test(s)
            </p>
          </div>

          {/* Stepper Chips */}
          <div className="flex flex-wrap items-center gap-1.5 bg-muted/50 p-1 rounded-lg text-xs shrink-0">
            <span
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${step === 1
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : step > 1
                  ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-muted-foreground"
                }`}
            >
              {step > 1 ? "✓ " : "1 · "}Lab, line & mode
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            <span
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${step === 2
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : step > 2
                  ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-muted-foreground"
                }`}
            >
              {step > 2 ? "✓ " : "2 · "}Add Extra Time
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            <span
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${step === 3
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground"
                }`}
            >
              3 · Review & Confirm
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 max-h-[58vh] sm:max-h-[62vh] xl:max-h-[65vh] 2xl:max-h-[70vh]">
          {/* STEP 1: Lab, line & mode */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Batch Controls Toolbar Card */}
              <div className="bg-card border rounded-lg p-3.5 space-y-2 shadow-2xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Apply to all selected tests
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                  {/* Choose Lab */}
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">Choose lab:</span>
                    <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                      <button
                        type="button"
                        onClick={() => handleBatchLab("K")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchLab === "K"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        Allot to Kinte
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBatchLab("H")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchLab === "H"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        Allot to H&C
                      </button>
                    </div>
                  </div>

                  {/* H&C Line */}
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">H&C line:</span>
                    <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                      <button
                        type="button"
                        onClick={() => handleBatchLine("H1")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchLine === "H1"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        Line 1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBatchLine("H2")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchLine === "H2"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        Line 2
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBatchLine("P")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchLine === "P"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                        title="Occupies Line 1 and Line 2 simultaneously"
                      >
                        Parallel (both lines)
                      </button>
                    </div>
                  </div>

                  {/* Scheduling Mode */}
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground font-medium">Scheduling mode:</span>
                    <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                      <button
                        type="button"
                        onClick={() => handleBatchMode("manual")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchMode === "manual"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        Select date & time
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBatchMode("auto")}
                        className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${activeBatchMode === "auto"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                          }`}
                      >
                        AUTO
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground pt-1 border-t">
                  <strong>AUTO</strong> places a test in the next vacant slot after the last block on that lab/line; each further AUTO test queues after the previous one. <strong>Parallel</strong> = the test occupies H&C Line 1 and Line 2 simultaneously.
                </p>
              </div>

              {/* Tests Table */}
              <div className="border rounded-lg overflow-x-auto bg-card">
                <table className="w-full text-left text-xs min-w-[940px]">
                  <thead className="bg-muted/40 border-b text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={items.length > 0 && items.every((i) => i.selected)}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                          aria-label="Select all tests"
                        />
                      </th>
                      <th className="p-3 min-w-[190px]">Test</th>
                      <th className="p-3 w-16">Block</th>
                      <th className="p-3 w-24">Lab</th>
                      <th className="p-3 w-24">Line</th>
                      <th className="p-3 w-24">Mode</th>
                      <th className="p-3 min-w-[160px]">Start (Manual)</th>
                      <th className="p-3 min-w-[130px]">Technician PIC</th>
                      <th className="p-3 min-w-[180px]">Resulting Slot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((it) => {
                      const slot = evaluatedSlots[it.item_id];
                      return (
                        <tr
                          key={it.item_id}
                          className={`hover:bg-muted/10 transition-colors ${it.selected ? "" : "opacity-40"
                            }`}
                        >
                          {/* Checkbox */}
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={it.selected}
                              onChange={(e) =>
                                handleToggleItem(it.item_id, e.target.checked)
                              }
                              className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                              aria-label={`Select ${it.test_name}`}
                            />
                          </td>

                          {/* Test name */}
                          <td className="p-3">
                            <div className="font-semibold text-foreground">
                              {it.test_name}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              default {it.default_lab === "K" ? "Kinte" : "H&C"}
                            </div>
                          </td>

                          {/* Block duration */}
                          <td className="p-3 font-mono font-medium text-foreground">
                            {formatMinutes(slot?.totalMin || 360)}
                          </td>

                          {/* Lab segmented toggle */}
                          <td className="p-3">
                            <div className="inline-flex rounded border p-0.5 bg-muted/40">
                              <button
                                type="button"
                                onClick={() => handleItemFieldChange(it.item_id, "lab", "K")}
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${it.lab === "K"
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:bg-background"
                                  }`}
                              >
                                Kinte
                              </button>
                              <button
                                type="button"
                                onClick={() => handleItemFieldChange(it.item_id, "lab", "H")}
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${it.lab === "H"
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:bg-background"
                                  }`}
                              >
                                H&C
                              </button>
                            </div>
                          </td>

                          {/* Line segmented toggle */}
                          <td className="p-3">
                            {it.lab === "H" ? (
                              <div className="inline-flex rounded border p-0.5 bg-muted/40">
                                <button
                                  type="button"
                                  onClick={() => handleItemFieldChange(it.item_id, "line", "H1")}
                                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${it.line === "H1"
                                    ? "bg-primary text-primary-foreground shadow-2xs"
                                    : "text-muted-foreground hover:bg-background"
                                    }`}
                                >
                                  L1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleItemFieldChange(it.item_id, "line", "H2")}
                                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${it.line === "H2"
                                    ? "bg-primary text-primary-foreground shadow-2xs"
                                    : "text-muted-foreground hover:bg-background"
                                    }`}
                                >
                                  L2
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleItemFieldChange(it.item_id, "line", "P")}
                                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${it.line === "P"
                                    ? "bg-primary text-primary-foreground shadow-2xs"
                                    : "text-muted-foreground hover:bg-background"
                                    }`}
                                  title="Parallel (both lines)"
                                >
                                  ∥
                                </button>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-[11px]">—</span>
                            )}
                          </td>

                          {/* Mode toggle */}
                          <td className="p-3">
                            <div className="inline-flex rounded border p-0.5 bg-muted/40">
                              <button
                                type="button"
                                onClick={() => handleItemFieldChange(it.item_id, "mode", "manual")}
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${it.mode === "manual"
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:bg-background"
                                  }`}
                              >
                                Manual
                              </button>
                              <button
                                type="button"
                                onClick={() => handleItemFieldChange(it.item_id, "mode", "auto")}
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${it.mode === "auto"
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:bg-background"
                                  }`}
                              >
                                AUTO
                              </button>
                            </div>
                          </td>

                          {/* Start (manual) input */}
                          <td className="p-3">
                            {it.mode === "manual" ? (
                              <Input
                                type="datetime-local"
                                value={it.manual_start}
                                onChange={(e) =>
                                  handleItemFieldChange(it.item_id, "manual_start", e.target.value)
                                }
                                className="h-7 text-xs w-44"
                              />
                            ) : (
                              <span className="text-muted-foreground text-xs italic">
                                Next Vacant
                              </span>
                            )}
                          </td>

                          {/* Technician PIC */}
                          <td className="p-3">
                            <select
                              value={it.technician_id}
                              onChange={(e) =>
                                handleItemFieldChange(
                                  it.item_id,
                                  "technician_id",
                                  Number(e.target.value)
                                )
                              }
                              className="h-7 px-2 text-xs border rounded bg-background text-foreground"
                            >
                              {techList.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Resulting slot */}
                          <td className="p-3">
                            {slot && it.selected ? (
                              <div className="space-y-1">
                                <div className="font-mono text-[11px] text-foreground font-semibold">
                                  {formatSlotDisplay(slot.start, slot.end)}
                                </div>
                                {slot.hasCollision && (
                                  <div className="text-[10px] text-rose-600 font-medium flex flex-col gap-0.5">
                                    <span>⚠️ {slot.conflictReason}</span>
                                    {slot.suggestedStart && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleItemFieldChange(
                                            it.item_id,
                                            "manual_start",
                                            toLocalDatetimeInput(slot.suggestedStart!)
                                          );
                                          handleItemFieldChange(it.item_id, "mode", "manual");
                                        }}
                                        className="text-[10px] underline text-primary text-left cursor-pointer hover:text-primary/80"
                                      >
                                        Use {formatSlotDisplay(slot.suggestedStart, new Date(slot.suggestedStart.getTime() + slot.totalMin * 60000))}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 2: Add extra time */}
          {step === 2 && currentStep2Item && (
            <div className="space-y-4">
              {/* Pagination tabs between selected tests */}
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Add extra time — test {step2Index + 1} of {selectedItems.length}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    <strong>{currentStep2Item.test_name}</strong> ·{" "}
                    {currentStep2Item.lab === "K"
                      ? "Kinte Calorimeter"
                      : currentStep2Item.line === "P"
                        ? "H&C Parallel (both lines)"
                        : currentStep2Item.line === "H1"
                          ? "H&C Line 1"
                          : "H&C Line 2"}{" "}
                    · {currentStep2Item.mode === "auto" ? "AUTO" : "Manual"}
                  </p>
                </div>

                {/* Test Selector Pills */}
                <div className="flex items-center gap-1">
                  {selectedItems.map((item, idx) => (
                    <button
                      key={item.item_id}
                      type="button"
                      onClick={() => setStep2Index(idx)}
                      className={`h-7 px-2.5 rounded text-xs font-semibold transition-all ${step2Index === idx
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-Column Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Form Inputs */}
                <div className="space-y-3 bg-card border rounded-lg p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-1.5">
                    Duration Breakdown (Minutes)
                  </h4>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-muted-foreground font-medium">Test duration (min)</label>
                      <Input
                        type="number"
                        min={1}
                        value={currentStep2Item.extra.test}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "test", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Standard duration</span>
                    </div>

                    <div>
                      <label className="text-muted-foreground font-medium">Installation — AC (min)</label>
                      <Input
                        type="number"
                        min={0}
                        value={currentStep2Item.extra.install}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "install", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Unit mounting & piping</span>
                    </div>

                    <div>
                      <label className="text-muted-foreground font-medium">Conditioning — lab (min)</label>
                      <Input
                        type="number"
                        min={0}
                        value={currentStep2Item.extra.conditioning}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "conditioning", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Chamber stabilisation</span>
                    </div>

                    <div>
                      <label className="text-muted-foreground font-medium">Buffer (min)</label>
                      <Input
                        type="number"
                        min={0}
                        value={currentStep2Item.extra.buffer}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "buffer", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Safety tolerance</span>
                    </div>

                    <div>
                      <label className="text-muted-foreground font-medium">Other extra (min)</label>
                      <Input
                        type="number"
                        min={0}
                        value={currentStep2Item.extra.other}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "other", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-muted-foreground font-medium">Reason for other</label>
                      <Input
                        placeholder="e.g. sample rework"
                        value={currentStep2Item.extra.otherReason}
                        onChange={(e) =>
                          handleExtraTimeChange(currentStep2Item.item_id, "otherReason", e.target.value)
                        }
                        className="h-8 mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Summary Card & Stacked Progress Bar */}
                <div className="bg-card border rounded-lg p-4 space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-muted-foreground uppercase font-bold tracking-wider">
                        Total Block Duration
                      </div>
                      <div className="text-3xl font-extrabold font-mono text-foreground mt-1">
                        {formatMinutes(
                          currentStep2Item.extra.test +
                          currentStep2Item.extra.install +
                          currentStep2Item.extra.conditioning +
                          currentStep2Item.extra.buffer +
                          currentStep2Item.extra.other
                        )}
                      </div>
                    </div>

                    {/* Stacked Colored Bar */}
                    {(() => {
                      const ex = currentStep2Item.extra;
                      const tot = Math.max(
                        1,
                        ex.test + ex.install + ex.conditioning + ex.buffer + ex.other
                      );
                      const pTest = (ex.test / tot) * 100;
                      const pInst = (ex.install / tot) * 100;
                      const pCond = (ex.conditioning / tot) * 100;
                      const pBuf = (ex.buffer / tot) * 100;
                      const pOth = (ex.other / tot) * 100;

                      return (
                        <div className="space-y-2">
                          <div className="h-4 w-full rounded-full overflow-hidden flex bg-muted">
                            <div
                              style={{ width: `${pTest}%` }}
                              className="bg-cyan-600 transition-all"
                              title={`Test: ${ex.test} min`}
                            />
                            <div
                              style={{ width: `${pInst}%` }}
                              className="bg-indigo-600 transition-all"
                              title={`Installation: ${ex.install} min`}
                            />
                            <div
                              style={{ width: `${pCond}%` }}
                              className="bg-amber-500 transition-all"
                              title={`Conditioning: ${ex.conditioning} min`}
                            />
                            <div
                              style={{ width: `${pBuf}%` }}
                              className="bg-slate-400 transition-all"
                              title={`Buffer: ${ex.buffer} min`}
                            />
                            <div
                              style={{ width: `${pOth}%` }}
                              className="bg-red-500 transition-all"
                              title={`Other: ${ex.other} min`}
                            />
                          </div>

                          {/* Legend */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-cyan-600" />
                              Test ({ex.test}m)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-indigo-600" />
                              Install ({ex.install}m)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Condition ({ex.conditioning}m)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-slate-400" />
                              Buffer ({ex.buffer}m)
                            </span>
                            {ex.other > 0 && (
                              <span className="flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-red-500" />
                                Other ({ex.other}m)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Resulting Slot Preview */}
                    {evaluatedSlots[currentStep2Item.item_id] && (
                      <div className="border-t pt-3">
                        <div className="text-xs text-muted-foreground font-semibold">
                          Resulting Slot
                        </div>
                        <div className="text-base font-bold font-mono text-foreground mt-0.5">
                          {formatSlotDisplay(
                            evaluatedSlots[currentStep2Item.item_id].start,
                            evaluatedSlots[currentStep2Item.item_id].end
                          )}
                        </div>

                        {evaluatedSlots[currentStep2Item.item_id].hasCollision && (
                          <div className="mt-2 p-2 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-1.5">
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              {evaluatedSlots[currentStep2Item.item_id].conflictReason}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] text-muted-foreground italic">
                    Press Confirm to save extra time parameters for this test.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Review & confirm */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Summary — {selectedItems.length} test(s) ready to schedule
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Review planned slots, chamber assignments, and conflict checks before confirming.
                </p>
              </div>

              {/* Review Table */}
              <div className="border rounded-lg overflow-x-auto bg-card">
                <table className="w-full text-left text-xs min-w-[850px]">
                  <thead className="bg-muted/40 border-b text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-3">Test</th>
                      <th className="p-3">Lab / Line</th>
                      <th className="p-3">Mode</th>
                      <th className="p-3">Start – End</th>
                      <th className="p-3">Total Duration</th>
                      <th className="p-3">PIC</th>
                      <th className="p-3">Conflict Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selectedItems.map((it) => {
                      const slot = evaluatedSlots[it.item_id];
                      const tech = techList.find((t) => t.id === it.technician_id);

                      return (
                        <tr key={it.item_id} className="hover:bg-muted/10">
                          <td className="p-3 font-semibold text-foreground">
                            {it.test_name}
                          </td>
                          <td className="p-3">
                            <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold bg-muted">
                              {it.lab === "K"
                                ? "Kinte"
                                : it.line === "P"
                                  ? "H&C Parallel (both)"
                                  : it.line === "H1"
                                    ? "H&C Line 1"
                                    : "H&C Line 2"}
                            </span>
                          </td>
                          <td className="p-3 uppercase font-mono font-medium text-[11px]">
                            {it.mode}
                          </td>
                          <td className="p-3 font-mono font-semibold text-foreground">
                            {slot ? formatSlotDisplay(slot.start, slot.end) : "—"}
                          </td>
                          <td className="p-3 font-mono">
                            {slot ? formatMinutes(slot.totalMin) : "—"}
                          </td>
                          <td className="p-3 text-muted-foreground font-medium">
                            {tech?.name || "Unassigned"}
                          </td>
                          <td className="p-3">
                            {slot?.hasCollision ? (
                              <div className="text-rose-600 font-semibold flex items-center gap-1 text-[11px]">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                <span>Collision</span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                <Check className="h-3 w-3" /> OK
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Conflict warning banner */}
              {anyCollisions && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Chamber slot conflict detected.</strong> Some manual tests overlap with existing work orders. You can go back and choose the suggested free slot, or click <strong>Insert & push others</strong> to automatically shift subsequent tests.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t bg-card flex items-center justify-between">
          <div className="text-xs text-muted-foreground font-medium">
            {selectedItems.length} test(s) selected
          </div>

          <div className="flex items-center gap-2">
            {step === 1 && (
              <>
                <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 font-semibold"
                  disabled={selectedItems.length === 0}
                  onClick={() => {
                    setStep(2);
                    setStep2Index(0);
                  }}
                >
                  <span>Next: add extra time</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </>
            )}

            {step === 2 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (step2Index > 0) {
                      setStep2Index((prev) => prev - 1);
                    } else {
                      setStep(1);
                    }
                  }}
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Back
                </Button>

                <Button
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  onClick={() => {
                    if (step2Index < selectedItems.length - 1) {
                      setStep2Index((prev) => prev + 1);
                    } else {
                      setStep(3);
                    }
                  }}
                >
                  {step2Index < selectedItems.length - 1 ? (
                    <>
                      <span>Next test</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </>
                  ) : (
                    <>
                      <span>Proceed to Review</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </>
                  )}
                </Button>
              </>
            )}

            {step === 3 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep(2)}
                  disabled={isSubmitting}
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Back
                </Button>

                <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>

                {anyCollisions && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-amber-700 border-amber-300 dark:border-amber-800 hover:bg-amber-50"
                    disabled={isSubmitting}
                    onClick={() => handleConfirmAllotment(true)}
                  >
                    Insert & push others
                  </Button>
                )}

                <Button
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5 shadow-xs"
                  disabled={isSubmitting || (anyCollisions && false)}
                  onClick={() => handleConfirmAllotment(false)}
                >
                  <Check className="h-4 w-4" />
                  <span>Confirm & add to calendar</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
