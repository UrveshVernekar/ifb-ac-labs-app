"use client";

import React, { useMemo, useRef, useEffect, useState } from "react";
import { ScheduleBlock, LabFacility, LabSetting } from "@/types";
import { Lock, Check, X, HelpCircle, AlertTriangle, User, Calendar, Clock, Box } from "lucide-react";

export interface TimelineCalendarProps {
  blocks: ScheduleBlock[];
  facilities: LabFacility[];
  settings?: LabSetting;
  mode?: "both" | "kinte" | "hc" | string;
  zoom?: "day" | "week" | "month";
  anchor?: Date;
  compact?: boolean;
  fullscreen?: boolean;
  readonly?: boolean;
  filter?: {
    model?: string;
    req?: string;
    tech?: string;
  };
  onBlockClick?: (block: ScheduleBlock) => void;
}

export function TimelineCalendar({
  blocks = [],
  facilities = [],
  settings,
  mode = "both",
  zoom = "week",
  anchor = new Date(),
  compact = false,
  fullscreen = false,
  readonly = false,
  filter,
  onBlockClick,
}: TimelineCalendarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredBlock, setHoveredBlock] = useState<{
    block: ScheduleBlock;
    x: number;
    y: number;
  } | null>(null);

  // Facility lanes mapping
  const activeLanes = useMemo(() => {
    let list: LabFacility[] = [];
    if (mode === "kinte") {
      list = facilities.filter((f) => f.facility_code === "K");
    } else if (mode === "hc") {
      list = facilities.filter((f) => f.facility_code?.startsWith("H"));
    } else {
      list = facilities;
    }
    // Default fallback if empty
    if (list.length === 0) {
      list = [
        { id: 1, lab_id: 1, facility_code: "K", facility_name: "Kinte Calorimeter", facility_type: "Chamber", is_operational: 1 },
        { id: 2, lab_id: 1, facility_code: "H1", facility_name: "H&C Line 1", facility_type: "Chamber", is_operational: 1 },
        { id: 3, lab_id: 1, facility_code: "H2", facility_name: "H&C Line 2", facility_type: "Chamber", is_operational: 1 },
      ];
    }
    return list;
  }, [facilities, mode]);

  // Compute time range & pixels per hour (pph)
  const { rangeStart, rangeEnd, pph, totalWidth } = useMemo(() => {
    const d = new Date(anchor);
    let start: number;
    let end: number;
    let pixelsPerHour: number;

    if (zoom === "day") {
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).getTime();
      start = dayStart;
      end = dayStart + 24 * 3600 * 1000;
      pixelsPerHour = compact ? 64 : 80;
    } else if (zoom === "month") {
      start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0).getTime();
      end = new Date(d.getFullYear(), d.getMonth() + 1, 1, 0, 0, 0).getTime();
      pixelsPerHour = 5;
    } else {
      // Default: week (Mon 00:00 to Sun 23:59:59)
      const currentDay = d.getDay();
      const diffToMon = currentDay === 0 ? -6 : 1 - currentDay;
      const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon, 0, 0, 0);
      start = mon.getTime();
      end = start + 7 * 24 * 3600 * 1000;
      pixelsPerHour = compact ? 12 : 16;
    }

    const durationHours = (end - start) / (3600 * 1000);
    const width = Math.round(durationHours * pixelsPerHour);

    return {
      rangeStart: start,
      rangeEnd: end,
      pph: pixelsPerHour,
      totalWidth: width,
    };
  }, [anchor, zoom, compact]);

  const pxPerMs = pph / (3600 * 1000);

  // Now indicator
  const now = Date.now();
  const showNow = now >= rangeStart && now <= rangeEnd;
  const nowLeft = showNow ? (now - rangeStart) * pxPerMs : -1;

  // Working hours
  const workStartMin = settings?.work_start_minute ?? 480; // 08:00
  const workEndMin = settings?.work_end_minute ?? 1200; // 20:00
  const sundayOff = settings?.sunday_off ?? 1;

  // Generate day columns & headers
  const dayColumns = useMemo(() => {
    const cols: Array<{
      date: Date;
      left: number;
      width: number;
      isToday: boolean;
      isSunday: boolean;
      dayLabel: string;
      hourMarks: Array<{ hour: number; left: number }>;
      offShading: Array<{ left: number; width: number }>;
    }> = [];

    const ONE_DAY_MS = 24 * 3600 * 1000;
    const nowDayStart = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime();

    for (let t = rangeStart; t < rangeEnd; t += ONE_DAY_MS) {
      const colDate = new Date(t);
      const colLeft = (t - rangeStart) * pxPerMs;
      const colWidth = ONE_DAY_MS * pxPerMs;
      const isToday = t === nowDayStart;
      const isSunday = colDate.getDay() === 0;

      // Label
      let dayLabel = "";
      if (zoom === "month") {
        dayLabel = `${colDate.getDate()} ${colDate.getDate() === 1 ? colDate.toLocaleDateString([], { month: "short" }) : ""}`;
      } else {
        dayLabel = `${colDate.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}${isToday ? " · Today" : ""}`;
      }

      // Hour marks
      const hourMarks: Array<{ hour: number; left: number }> = [];
      if (zoom === "day") {
        for (let h = 0; h < 24; h++) {
          hourMarks.push({ hour: h, left: h * 3600 * 1000 * pxPerMs });
        }
      } else if (zoom === "week") {
        for (const h of [0, 8, 12, 16, 20]) {
          hourMarks.push({ hour: h, left: h * 3600 * 1000 * pxPerMs });
        }
      }

      // Off-work shading
      const offShading: Array<{ left: number; width: number }> = [];
      if (sundayOff && isSunday) {
        offShading.push({ left: 0, width: colWidth });
      } else {
        // Morning off: 00:00 to workStartMin
        const morningWidth = (workStartMin / 60) * 3600 * 1000 * pxPerMs;
        offShading.push({ left: 0, width: morningWidth });
        // Evening off: workEndMin to 24:00
        const eveningStart = (workEndMin / 60) * 3600 * 1000 * pxPerMs;
        const eveningWidth = colWidth - eveningStart;
        if (eveningWidth > 0) {
          offShading.push({ left: eveningStart, width: eveningWidth });
        }
      }

      cols.push({
        date: colDate,
        left: colLeft,
        width: colWidth,
        isToday,
        isSunday,
        dayLabel,
        hourMarks,
        offShading,
      });
    }

    return cols;
  }, [rangeStart, rangeEnd, pxPerMs, zoom, workStartMin, workEndMin, sundayOff]);

  // Track the view key we last centered for so we only center on mount / view switch
  const lastCenteredViewRef = useRef<string | null>(null);

  // Center horizontally on NOW or 08:00 AM on mount / anchor navigation
  useEffect(() => {
    if (!containerRef.current) return;
    const viewKey = `${zoom}-${new Date(anchor).toDateString()}`;
    if (lastCenteredViewRef.current === viewKey) return;

    const container = containerRef.current;
    if (showNow && nowLeft > 0) {
      container.scrollLeft = Math.max(0, nowLeft - container.clientWidth / 2);
      lastCenteredViewRef.current = viewKey;
    } else if (zoom === "day") {
      container.scrollLeft = Math.max(0, 8 * pph - 40);
      lastCenteredViewRef.current = viewKey;
    } else {
      // Find closest block
      const firstBlock = blocks.find((b) => {
        const s = new Date(b.planned_start).getTime();
        return s >= rangeStart && s <= rangeEnd;
      });
      if (firstBlock) {
        const bStart = new Date(firstBlock.planned_start).getTime();
        const bLeft = (bStart - rangeStart) * pxPerMs;
        container.scrollLeft = Math.max(0, bLeft - 120);
        lastCenteredViewRef.current = viewKey;
      } else if (blocks.length > 0) {
        lastCenteredViewRef.current = viewKey;
      }
    }
  }, [anchor, zoom, showNow, nowLeft, pxPerMs, rangeStart, rangeEnd, blocks, pph]);

  const rowHeight = compact ? 56 : 74;
  const blockHeight = compact ? 42 : 56;

  return (
    <div className="relative border border-border rounded-lg overflow-hidden bg-card text-card-foreground shadow-2xs select-none">
      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-auto"
        style={{
          maxHeight: fullscreen ? "calc(100vh - 155px)" : compact ? "340px" : "calc(100vh - 290px)",
          minHeight: "220px",
        }}
      >
        <div className="relative" style={{ width: `${totalWidth + 140}px`, minWidth: "100%" }}>
          {/* Header Axis */}
          <div className="sticky top-0 z-30 flex border-b border-border bg-card">
            {/* Sticky Facility Header cell */}
            <div className="sticky left-0 z-40 w-[140px] shrink-0 border-r border-border bg-card flex items-center px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground shadow-[2px_0_5px_rgba(0,0,0,0.03)]">
              Facility
            </div>

            {/* Time Axis Header */}
            <div className="relative h-11 shrink-0 overflow-hidden" style={{ width: `${totalWidth}px` }}>
              {dayColumns.map((col, idx) => (
                <React.Fragment key={`col-hdr-${idx}`}>
                  {/* Day Date Label */}
                  <div
                    className={`absolute top-0 h-6 px-2 text-[11.5px] font-semibold border-l border-border/80 whitespace-nowrap overflow-hidden flex items-center ${col.isToday ? "text-primary font-bold bg-primary/10" : "text-muted-foreground"
                      }`}
                    style={{ left: `${col.left}px`, width: `${col.width}px` }}
                  >
                    {col.dayLabel}
                  </div>

                  {/* Hour marks */}
                  {col.hourMarks.map((hm) => (
                    <div
                      key={`hm-${idx}-${hm.hour}`}
                      className="absolute top-6 h-5 px-1.5 text-[10px] font-mono text-muted-foreground/70 border-l border-border/30 flex items-center"
                      style={{ left: `${col.left + hm.left}px` }}
                    >
                      {String(hm.hour).padStart(2, "0")}
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Facility Lanes */}
          {activeLanes.map((fac, laneIdx) => {
            // Filter blocks for this facility
            const laneBlocks = blocks.filter((b) => {
              if (b.facility_id !== fac.id && b.facility_code !== fac.facility_code) return false;
              const bStart = new Date(b.planned_start).getTime();
              const bEnd = new Date(b.planned_end).getTime();
              if (bEnd <= rangeStart || bStart >= rangeEnd) return false;

              // Filter props
              if (filter?.model && b.model_code && !b.model_code.toLowerCase().includes(filter.model.toLowerCase())) {
                return false;
              }
              if (filter?.req && b.request_id && String(b.request_id) !== String(filter.req)) {
                return false;
              }
              if (filter?.tech && b.technician_id && String(b.technician_id) !== String(filter.tech)) {
                return false;
              }
              return true;
            });

            return (
              <div
                key={`lane-${fac.id || laneIdx}`}
                className={`flex border-b border-border ${laneIdx === 0 && activeLanes.length > 1 ? "border-b-2" : ""}`}
              >
                {/* Sticky Facility Label on Left */}
                <div
                  className="sticky left-0 z-20 w-[140px] shrink-0 border-r border-border bg-card px-3.5 py-2 flex flex-col justify-center shadow-[2px_0_5px_rgba(0,0,0,0.03)]"
                  style={{ height: `${rowHeight}px` }}
                >
                  <span className="font-bold text-xs text-foreground leading-tight truncate">
                    {fac.facility_name?.split(" ")[0] || fac.facility_code}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {fac.facility_code === "K"
                      ? "1 lane"
                      : fac.facility_code?.startsWith("H")
                        ? `Line ${fac.facility_code.replace("H", "")}`
                        : fac.facility_code}
                  </span>
                </div>

                {/* Timeline Canvas */}
                <div
                  className="relative shrink-0 overflow-hidden bg-background/40"
                  style={{ width: `${totalWidth}px`, height: `${rowHeight}px` }}
                >
                  {/* Grid Lines & Off-hours Shading */}
                  {dayColumns.map((col, idx) => (
                    <React.Fragment key={`lane-bg-${laneIdx}-${idx}`}>
                      {/* Off-hours shading */}
                      {col.offShading.map((sh, sIdx) => (
                        <div
                          key={`sh-${idx}-${sIdx}`}
                          className={`absolute top-0 bottom-0 pointer-events-none ${col.isSunday
                            ? "bg-muted/60 dark:bg-muted/40"
                            : "opacity-30 dark:opacity-20"
                            }`}
                          style={{
                            left: `${col.left + sh.left}px`,
                            width: `${sh.width}px`,
                            backgroundImage: !col.isSunday
                              ? "repeating-linear-gradient(135deg, transparent, transparent 6px, currentColor 6px, currentColor 7px)"
                              : undefined,
                          }}
                        />
                      ))}

                      {/* Day Divider Line */}
                      <div
                        className="absolute top-0 bottom-0 w-px bg-border pointer-events-none"
                        style={{ left: `${col.left}px` }}
                      />

                      {/* Hourly lines if day view */}
                      {zoom === "day" &&
                        col.hourMarks.slice(1).map((hm) => (
                          <div
                            key={`vh-${idx}-${hm.hour}`}
                            className="absolute top-0 bottom-0 w-px bg-border/25 pointer-events-none"
                            style={{ left: `${col.left + hm.left}px` }}
                          />
                        ))}
                    </React.Fragment>
                  ))}

                  {/* Red NOW marker */}
                  {showNow && (
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-red-600 z-15 pointer-events-none"
                      style={{ left: `${nowLeft}px` }}
                    >
                      <span className="absolute top-1 left-1 px-1 py-0.5 bg-red-600 text-[9px] font-bold text-white rounded-xs tracking-wider shadow-xs">
                        NOW
                      </span>
                    </div>
                  )}

                  {/* Test Blocks */}
                  {laneBlocks.map((b) => {
                    const bStart = new Date(b.planned_start).getTime();
                    const bEnd = new Date(b.planned_end).getTime();
                    const bBaseEnd = b.base_end ? new Date(b.base_end).getTime() : null;

                    const effectiveEnd =
                      b.status === "inprogress" && now > bEnd ? now : bEnd;

                    const left = Math.max(0, (Math.max(bStart, rangeStart) - rangeStart) * pxPerMs);
                    const width = Math.max(20, (Math.min(effectiveEnd, rangeEnd) - Math.max(bStart, rangeStart)) * pxPerMs);

                    // Overrun portion
                    const isOverrunning =
                      (b.status === "inprogress" && now > bEnd) ||
                      (bBaseEnd && bBaseEnd < bEnd && b.block_kind === "test");

                    const overrunLeft = isOverrunning && bBaseEnd && bBaseEnd > bStart
                      ? (bBaseEnd - Math.max(bStart, rangeStart)) * pxPerMs
                      : isOverrunning && bEnd > bStart
                        ? (bEnd - Math.max(bStart, rangeStart)) * pxPerMs
                        : 0;

                    const overrunWidth = isOverrunning && overrunLeft > 0 ? Math.max(8, width - overrunLeft) : 0;

                    // Block styling
                    let bgStyle: React.CSSProperties = {};
                    let containerCls = "border shadow-2xs text-xs";

                    if (b.block_kind === "special" || b.is_locked === 1) {
                      containerCls += " bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-500";
                    } else if (b.status === "inprogress") {
                      if (now > bEnd) {
                        // Delayed in progress
                        containerCls += " bg-red-600 border-red-700 text-white";
                      } else {
                        containerCls += " bg-[#fde68a] dark:bg-[#78350f] text-[#78350f] dark:text-[#fef3c7] border-[#d97706] shadow-[inset_4px_0_0_#d97706]";
                      }
                    } else if (b.status === "completed") {
                      containerCls += " bg-[#16a34a] border-[#15803d] text-white font-medium";
                    } else if (b.status === "delayed") {
                      containerCls += " bg-[#dc2626] border-[#991b1b] text-white";
                    } else if (b.status === "cancelled") {
                      containerCls += " bg-slate-300 dark:bg-slate-800 border-slate-600 text-slate-700 opacity-60";
                    } else {
                      // Planned: mint hatched in light mode, deep emerald hatched in dark mode
                      containerCls += " bg-[repeating-linear-gradient(135deg,#dcfce7,#dcfce7_6px,#bbf7d0_6px,#bbf7d0_9px)] dark:bg-[repeating-linear-gradient(135deg,#064e3b,#064e3b_6px,#065f46_6px,#065f46_9px)] border-[#16a34a] dark:border-[#10b981] text-[#064e3b] dark:text-[#f0fdf4]";
                    }

                    const startTimeStr = new Date(b.planned_start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
                    const endTimeStr = new Date(b.planned_end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

                    return (
                      <div
                        key={`blk-${b.id}`}
                        onClick={() => onBlockClick?.(b)}
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredBlock({
                            block: b,
                            x: rect.left + rect.width / 2,
                            y: rect.bottom + 8,
                          });
                        }}
                        onMouseLeave={() => setHoveredBlock(null)}
                        className={`absolute top-2 rounded-md overflow-hidden cursor-pointer flex flex-col justify-center px-2 z-10 transition-all hover:z-25 hover:ring-2 hover:ring-blue-500 hover:shadow-md ${containerCls}`}
                        style={{
                          left: `${left}px`,
                          width: `${width}px`,
                          height: `${blockHeight}px`,
                          ...bgStyle,
                        }}
                      >
                        {/* Overrun striped portion */}
                        {isOverrunning && overrunWidth > 0 && (
                          <div
                            className="absolute top-0 bottom-0 pointer-events-none"
                            style={{
                              left: `${overrunLeft}px`,
                              width: `${overrunWidth}px`,
                              background:
                                "repeating-linear-gradient(135deg, #dc2626, #dc2626 4px, #f87171 4px, #f87171 8px)",
                              borderLeft: "2px solid #7f1d1d",
                            }}
                            title="Overrun / Delayed portion"
                          />
                        )}

                        {/* Top-right Badges */}
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-12">
                          {b.is_locked === 1 && (
                            <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-white" title="Locked schedule">
                              <Lock className="h-2.5 w-2.5" />
                            </span>
                          )}

                          {b.status === "completed" && (
                            <span
                              className={`w-4 h-4 rounded-full flex items-center justify-center text-white ${b.technician_remark === "NG" ? "bg-red-700" : "bg-emerald-700"
                                }`}
                              title={b.technician_remark === "NG" ? "NG Result" : "OK Result"}
                            >
                              {b.technician_remark === "NG" ? (
                                <X className="h-2.5 w-2.5" />
                              ) : (
                                <Check className="h-2.5 w-2.5" />
                              )}
                            </span>
                          )}

                          {b.status === "inprogress" && (
                            <span className="w-4 h-4 rounded-full bg-amber-600 flex items-center justify-center text-white" title="Active in-progress test">
                              <HelpCircle className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>

                        {/* Block Title and Details */}
                        <span className="font-bold text-[11px] leading-tight truncate pr-6 z-11">
                          {b.title}
                        </span>
                        <span className="text-[10px] opacity-90 truncate font-mono z-11">
                          {startTimeStr}–{endTimeStr}
                          {b.model_code ? ` · ${b.model_code}` : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredBlock && (
        <div
          className="fixed z-50 p-3 rounded-lg bg-popover text-popover-foreground border shadow-xl text-xs space-y-1.5 max-w-xs pointer-events-none transition-opacity"
          style={{
            left: `${Math.max(160, Math.min((typeof window !== "undefined" ? window.innerWidth : 1000) - 160, hoveredBlock.x))}px`,
            top: `${hoveredBlock.y}px`,
            transform: "translateX(-50%)",
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b pb-1">
            <span className="font-bold text-foreground text-xs">{hoveredBlock.block.title}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">
              {hoveredBlock.block.facility_code}
            </span>
          </div>

          <div className="space-y-1 text-muted-foreground text-[11px]">
            {hoveredBlock.block.request_no && (
              <p>
                Request: <strong className="text-foreground">{hoveredBlock.block.request_no}</strong>
              </p>
            )}
            {hoveredBlock.block.model_code && (
              <p>
                Model: <strong className="text-foreground">{hoveredBlock.block.model_code}</strong>
                {hoveredBlock.block.model_name ? ` (${hoveredBlock.block.model_name})` : ""}
              </p>
            )}
            <p>
              Timing:{" "}
              <strong className="text-foreground font-mono">
                {new Date(hoveredBlock.block.planned_start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {" – "}
                {new Date(hoveredBlock.block.planned_end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </strong>
            </p>
            {hoveredBlock.block.technician_name && (
              <p>
                Technician: <strong className="text-foreground">{hoveredBlock.block.technician_name}</strong>
              </p>
            )}
            {Boolean((hoveredBlock.block.total_delay_minutes ?? 0) > 0) && (
              <p className="text-red-600 font-semibold">
                Delay: +{hoveredBlock.block.total_delay_minutes} min{" "}
                {hoveredBlock.block.delay_reason ? `(${hoveredBlock.block.delay_reason})` : ""}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
