"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { TimelineCalendar } from "@/components/calendar/timeline-calendar";
import { CalendarBlockDrawer } from "@/components/calendar/calendar-block-drawer";
import { CalendarLegend } from "@/components/calendar/calendar-legend";
import { UnscheduledTray } from "@/components/calendar/unscheduled-tray";
import { ColumnConfig, ScheduleBlock, LabFacility, LabSetting, UnscheduledTestItem } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  Lock,
  Layers,
  Filter,
  Maximize2,
  Minimize2,
} from "lucide-react";

export default function CalendarPage() {
  const { activeLab, user } = useAuth();
  const { notify } = useNotification();
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [facilities, setFacilities] = useState<LabFacility[]>([]);
  const [settings, setSettings] = useState<LabSetting | undefined>();
  const [unscheduled, setUnscheduled] = useState<UnscheduledTestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Calendar view controls
  const [mode, setMode] = useState<"both" | "kinte" | "hc">("both");
  const [zoom, setZoom] = useState<"day" | "week" | "month">("week");
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [viewFormat, setViewFormat] = useState<"gantt" | "table">("gantt");
  const [showTray, setShowTray] = useState(true);
  const [selectedBlock, setSelectedBlock] = useState<ScheduleBlock | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const calendarContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (calendarContainerRef.current?.requestFullscreen) {
          await calendarContainerRef.current.requestFullscreen();
        }
      } catch {
        // CSS fixed-inset fallback already active
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore if not in native fullscreen
      }
    }
  };

  // Dropdown filters
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [selectedReq, setSelectedReq] = useState<string>("");
  const [selectedTech, setSelectedTech] = useState<string>("");

  const fetchCalendar = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const res = await fetch(`/api/calendar?labId=${labId}`);
      if (res.ok) {
        const json = await res.json();
        setBlocks(json.blocks || []);
        setFacilities(json.facilities || []);
        setSettings(json.settings);
        setUnscheduled(json.unscheduled || []);
      }
    } catch (err) {
      console.error("Failed to load calendar data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
  }, [activeLab]);

  // Unique filter lists
  const modelOptions = useMemo(() => {
    const set = new Set<string>();
    blocks.forEach((b) => b.model_code && set.add(b.model_code));
    unscheduled.forEach((u) => u.model_code && set.add(u.model_code));
    return Array.from(set).sort();
  }, [blocks, unscheduled]);

  const requestOptions = useMemo(() => {
    const map = new Map<string, { id: number; no: string }>();
    blocks.forEach((b) => b.request_no && map.set(b.request_no, { id: b.request_id || 0, no: b.request_no }));
    return Array.from(map.values()).sort((a, b) => a.no.localeCompare(b.no));
  }, [blocks]);

  const technicianOptions = useMemo(() => {
    const map = new Map<number, string>();
    blocks.forEach((b) => b.technician_id && b.technician_name && map.set(b.technician_id, b.technician_name));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [blocks]);

  // Date Navigation handlers
  const handleNav = (direction: number) => {
    const newAnchor = new Date(anchor);
    if (direction === 0) {
      setAnchor(new Date());
      return;
    }
    if (zoom === "day") {
      newAnchor.setDate(newAnchor.getDate() + direction);
    } else if (zoom === "week") {
      newAnchor.setDate(newAnchor.getDate() + direction * 7);
    } else if (zoom === "month") {
      newAnchor.setMonth(newAnchor.getMonth() + direction);
    }
    setAnchor(newAnchor);
  };

  // Formatted date label for current view
  const rangeLabel = useMemo(() => {
    const d = new Date(anchor);
    if (zoom === "day") {
      return d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    }
    if (zoom === "month") {
      return d.toLocaleDateString([], { month: "long", year: "numeric" });
    }
    // Week
    const currentDay = d.getDay();
    const diffToMon = currentDay === 0 ? -6 : 1 - currentDay;
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
    return `${mon.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })} – ${sun.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`;
  }, [anchor, zoom]);

  // Export CSV Handler
  const handleExportCSV = () => {
    if (!blocks.length) return;
    const headers = ["Block ID", "Facility", "Title", "Request No", "Model", "Technician", "Start", "End", "Status"];
    const rows = blocks.map((b) => [
      b.id,
      b.facility_code || "",
      `"${b.title.replace(/"/g, '""')}"`,
      b.request_no || "",
      b.model_code || "",
      b.technician_name || "",
      b.planned_start,
      b.planned_end,
      b.status,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Master_Calendar_${activeLab?.lab_code || "DQA"}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Table columns for DataTable view
  const columns: ColumnConfig<ScheduleBlock>[] = [
    {
      key: "facility_code",
      header: "Facility",
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className="font-mono text-xs">
          {row.facility_code}
        </Badge>
      ),
    },
    {
      key: "title",
      header: "Test Block Title",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.is_locked === 1 && <Lock className="h-3 w-3 text-amber-500 shrink-0" />}
          <span className="font-semibold text-foreground">{row.title}</span>
        </div>
      ),
    },
    {
      key: "request_no",
      header: "Request No.",
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs">
          {row.request_no || "Maintenance / Special"}
        </span>
      ),
    },
    {
      key: "model_code",
      header: "Product Model",
      sortable: true,
      render: (row) => row.model_code || "—",
    },
    {
      key: "planned_start",
      header: "Planned Start",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap text-xs">
          {new Date(row.planned_start).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
        </span>
      ),
    },
    {
      key: "planned_end",
      header: "Planned End",
      sortable: true,
      render: (row) => (
        <span className="text-muted-foreground whitespace-nowrap text-xs">
          {new Date(row.planned_end).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => (
        <Badge
          variant={row.status === "completed" ? "default" : row.status === "inprogress" ? "destructive" : "secondary"}
          className="text-xs capitalize"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: "technician_name",
      header: "Assigned Tech",
      sortable: true,
      render: (row) => row.technician_name || "—",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Calendar"
        description="The single DQA calendar · Kinte (1 lane) · H&C (Line 1 + Line 2) · drag blocks to re-plan"
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Master Calendar" }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewFormat(viewFormat === "gantt" ? "table" : "gantt")}
              className="gap-1.5 text-xs"
            >
              {viewFormat === "gantt" ? <TableIcon className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
              <span>{viewFormat === "gantt" ? "Table View" : "Timeline View"}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTray(!showTray)}
              className="gap-1.5 text-xs"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{showTray ? "Hide Unscheduled" : `Unscheduled (${unscheduled.length})`}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>

            <Button size="sm" className="gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Special request</span>
            </Button>
          </div>
        }
      />

      {viewFormat === "table" ? (
        <DataTable
          data={blocks}
          columns={columns}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          enableExport={true}
          exportFileName={`Master_Calendar_${activeLab?.lab_code || "DQA"}`}
          searchPlaceholder="Search schedule blocks..."
          isLoading={loading}
          emptyText="No scheduled blocks found."
        />
      ) : (
        <div className={`grid grid-cols-1 ${showTray ? "xl:grid-cols-[1fr_300px]" : ""} gap-5 items-start`}>
          {/* Main Gantt Canvas & Toolbar */}
          <div className="space-y-4 min-w-0">
            <div
              ref={calendarContainerRef}
              className={
                isFullscreen
                  ? "fixed inset-0 z-[100] bg-background flex flex-col overflow-hidden"
                  : ""
              }
            >
            <Card className={`border shadow-2xs overflow-hidden ${isFullscreen ? "flex-1 flex flex-col rounded-none border-0" : ""}`}>
              {/* Calendar Toolbar (Facility, Zoom, Nav, Filters) */}
              <div className="p-3 border-b bg-card flex flex-wrap items-center justify-between gap-3 text-xs">
                {/* Left controls: Facility segment + Zoom segment */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Facility View */}
                  <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
                    <button
                      onClick={() => setMode("both")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        mode === "both" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Both labs
                    </button>
                    <button
                      onClick={() => setMode("kinte")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        mode === "kinte" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Kinte
                    </button>
                    <button
                      onClick={() => setMode("hc")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        mode === "hc" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      H&amp;C
                    </button>
                  </div>

                  {/* Zoom View */}
                  <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
                    <button
                      onClick={() => setZoom("day")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        zoom === "day" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Day
                    </button>
                    <button
                      onClick={() => setZoom("week")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        zoom === "week" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Week
                    </button>
                    <button
                      onClick={() => setZoom("month")}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-all ${
                        zoom === "month" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Month
                    </button>
                  </div>

                  {/* Date Navigation */}
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => handleNav(-1)} className="h-7 w-7 p-0">
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleNav(0)} className="h-7 px-2.5 text-xs">
                      Today
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleNav(1)} className="h-7 w-7 p-0">
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <span className="font-semibold text-foreground text-xs pl-1">
                    {rangeLabel}
                  </span>
                </div>

                {/* Right controls: Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="h-7 px-2 border rounded bg-background text-xs text-foreground focus:outline-hidden"
                  >
                    <option value="">All models</option>
                    {modelOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedReq}
                    onChange={(e) => setSelectedReq(e.target.value)}
                    className="h-7 px-2 border rounded bg-background text-xs text-foreground focus:outline-hidden max-w-[140px]"
                  >
                    <option value="">All requests</option>
                    {requestOptions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.no.split("/").slice(-2).join("/")}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedTech}
                    onChange={(e) => setSelectedTech(e.target.value)}
                    className="h-7 px-2 border rounded bg-background text-xs text-foreground focus:outline-hidden max-w-[130px]"
                  >
                    <option value="">All technicians</option>
                    {technicianOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={toggleFullscreen}
                    className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
                    title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen Calendar"}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5" />
                        <span>Exit Fullscreen</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Fullscreen</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Gantt Calendar View */}
              <div className={`p-3 ${isFullscreen ? "flex-1 min-h-0" : ""}`}>
                <TimelineCalendar
                  blocks={blocks}
                  facilities={facilities}
                  settings={settings}
                  mode={mode}
                  zoom={zoom}
                  anchor={anchor}
                  compact={false}
                  fullscreen={isFullscreen}
                  filter={{
                    model: selectedModel,
                    req: selectedReq,
                    tech: selectedTech,
                  }}
                  onBlockClick={(blk) => {
                    setSelectedBlock(blk);
                    setIsDrawerOpen(true);
                  }}
                />
              </div>

              {/* Legend Footer */}
              <div className="p-3 border-t bg-muted/20">
                <CalendarLegend />
              </div>
            </Card>
            </div>
          </div>

          {/* Right-side Unscheduled Tray */}
          {showTray && (
            <div className="w-full">
              <UnscheduledTray
                items={unscheduled}
                onAllotAll={async (reqId, items) => {
                  try {
                    const res = await fetch("/api/calendar", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "allot_all",
                        request_id: reqId,
                        technician_id: user?.id || 8,
                      }),
                    });
                    if (res.ok) {
                      notify({
                        type: "SUCCESS",
                        title: "Allotted to Chambers",
                        message: `Successfully scheduled all ${items.length} test(s) to the master calendar.`,
                      });
                      fetchCalendar();
                    } else {
                      const err = await res.json();
                      notify({ type: "ERROR", title: "Allotment Failed", message: err.error || "Failed to allot tests" });
                    }
                  } catch (err: any) {
                    notify({ type: "ERROR", title: "Error", message: err.message });
                  }
                }}
                onAllotItem={async (item) => {
                  try {
                    const res = await fetch("/api/calendar", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "allot_item",
                        item_id: item.item_id,
                        technician_id: user?.id || 8,
                      }),
                    });
                    if (res.ok) {
                      notify({
                        type: "SUCCESS",
                        title: "Test Scheduled",
                        message: `Placed "${item.test_name}" on chamber schedule.`,
                      });
                      fetchCalendar();
                    } else {
                      const err = await res.json();
                      notify({ type: "ERROR", title: "Scheduling Failed", message: err.error || "Failed to place test" });
                    }
                  } catch (err: any) {
                    notify({ type: "ERROR", title: "Error", message: err.message });
                  }
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Block Detail / Re-plan / Lock / Unschedule Drawer */}
      <CalendarBlockDrawer
        block={selectedBlock}
        facilities={facilities}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedBlock(null);
        }}
        onSuccess={fetchCalendar}
      />
    </div>
  );
}
