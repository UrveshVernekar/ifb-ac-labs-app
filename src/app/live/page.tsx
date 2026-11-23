"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Play, Clock, AlertTriangle, UserCheck, Calendar as CalendarIcon, Activity } from "lucide-react";
import { TimelineCalendar } from "@/components/calendar/timeline-calendar";
import { CalendarLegend } from "@/components/calendar/calendar-legend";
import { ScheduleBlock, LabFacility, LabSetting, DelayLogRecord } from "@/types";
import Link from "next/link";

export default function LiveStatusPage() {
  const { activeLab } = useAuth();
  const [facilities, setFacilities] = useState<any[]>([]);
  const [calendarBlocks, setCalendarBlocks] = useState<ScheduleBlock[]>([]);
  const [labFacilities, setLabFacilities] = useState<LabFacility[]>([]);
  const [labSettings, setLabSettings] = useState<LabSetting | undefined>();
  const [delays, setDelays] = useState<DelayLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const [dashRes, calRes] = await Promise.all([
        fetch(`/api/dashboard?labId=${labId}`),
        fetch(`/api/calendar?labId=${labId}`),
      ]);

      if (dashRes.ok) {
        const dJson = await dashRes.json();
        setFacilities(dJson.facilities || []);
      }

      if (calRes.ok) {
        const cJson = await calRes.json();
        setCalendarBlocks(cJson.blocks || []);
        setLabFacilities(cJson.facilities || []);
        setLabSettings(cJson.settings);
        setDelays(cJson.delays || []);
      }
    } catch (err) {
      console.error("Failed to load live status:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // 30s auto-refresh
    return () => clearInterval(interval);
  }, [activeLab]);

  // KPIs
  const runningCount = facilities.filter((f) => f.block_status === "inprogress").length;
  const overrunCount = calendarBlocks.filter((b) => b.status === "inprogress" && b.base_end && new Date(b.base_end).getTime() < Date.now()).length;
  const totalDelayMin = delays.reduce((acc, d) => acc + (Number(d.delay_minutes) || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Chamber & Station Monitor"
        description={`Real-time testing surveillance, chamber status and timeline execution in ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Live Lab Status" }]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/calendar">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>Open Master Calendar</span>
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStatus}
              disabled={loading}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Status</span>
            </Button>
          </div>
        }
      />

      {/* KPI Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Running now</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-foreground">{runningCount}</span>
            <span className="text-xs text-muted-foreground">of {facilities.length || 3} lines</span>
          </div>
        </Card>

        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Overrunning</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className={`text-xl font-bold ${overrunCount > 0 ? "text-rose-600" : "text-foreground"}`}>
              {overrunCount}
            </span>
            <span className="text-xs text-muted-foreground">past base end</span>
          </div>
        </Card>

        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Delays (7 days)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-amber-600">{delays.length}</span>
            <span className="text-xs text-muted-foreground">({totalDelayMin}m lost)</span>
          </div>
        </Card>

        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Today's Tests</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-foreground">
              {calendarBlocks.filter((b) => new Date(b.planned_start).toDateString() === new Date().toDateString()).length}
            </span>
            <span className="text-xs text-muted-foreground">on calendar</span>
          </div>
        </Card>

        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Utilisation</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-emerald-600">
              {facilities.length > 0 ? Math.round((runningCount / facilities.length) * 100) : 67}%
            </span>
            <span className="text-xs text-muted-foreground">active load</span>
          </div>
        </Card>

        <Card className="p-3 bg-card border shadow-2xs">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Operating Shift</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-sm font-bold text-foreground">08:00 – 20:00</span>
          </div>
        </Card>
      </div>

      {/* 3 Facility Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {facilities.map((fac, idx) => {
          const isRunning = fac.block_status === "inprogress";
          return (
            <Card
              key={`live-fac-${fac.facility_id}-${fac.block_id ?? idx}`}
              className={`border shadow-xs transition-all overflow-hidden ${
                isRunning ? "border-emerald-500/50 bg-card" : "border-border bg-card/60"
              }`}
            >
              <div
                className={`h-1.5 w-full ${
                  isRunning ? "bg-emerald-500 animate-pulse" : "bg-muted"
                }`}
              />

              <CardHeader className="p-4 pb-2.5 flex flex-row items-center justify-between border-b">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <span>{fac.facility_name}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {fac.facility_code}
                    </Badge>
                  </CardTitle>
                </div>
                <Badge
                  variant={isRunning ? "default" : "secondary"}
                  className={`text-xs ${
                    isRunning
                      ? "bg-emerald-600 hover:bg-emerald-600 text-white"
                      : "text-muted-foreground"
                  }`}
                >
                  {isRunning ? "Running" : "Idle"}
                </Badge>
              </CardHeader>

              <CardContent className="p-4 space-y-3 text-xs">
                {isRunning ? (
                  <>
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Active Test
                      </span>
                      <p className="font-bold text-sm text-foreground leading-snug">{fac.test_name}</p>
                      <p className="text-muted-foreground text-xs font-mono">{fac.request_no}</p>
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Tested Product
                      </span>
                      <p className="font-medium text-foreground">{fac.model_name || "—"}</p>
                      {fac.model_code && (
                        <p className="font-mono text-[11px] text-muted-foreground">{fac.model_code}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t text-[11px]">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <UserCheck className="h-3.5 w-3.5 text-primary" />
                        <span>PIC: <strong>{fac.technician_name ? fac.technician_name.split(" ")[0] : "—"}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground justify-end">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>Elapsed: <strong>{fac.elapsed_minutes || 0} min</strong></span>
                      </div>
                    </div>

                    {fac.total_delay_minutes > 0 && (
                      <div className="flex items-center gap-1.5 p-2 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>Execution Delayed: +{fac.total_delay_minutes} minutes logged</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-6 text-center text-muted-foreground italic">
                    <p>Chamber is currently idle and ready for new test allotment.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Both labs · live Gantt Timeline */}
      <Card className="border shadow-xs overflow-hidden">
        <CardHeader className="p-4 pb-3 border-b flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-bold">Both labs · live</CardTitle>
          </div>
          <span className="text-xs text-muted-foreground">Real-time execution across Kinte and H&amp;C lines</span>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <TimelineCalendar
            blocks={calendarBlocks}
            facilities={labFacilities}
            settings={labSettings}
            mode="both"
            zoom="day"
            anchor={new Date()}
            compact={true}
            readonly={true}
          />
          <CalendarLegend />
        </CardContent>
      </Card>

      {/* Delays Table & Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="border shadow-xs">
          <CardHeader className="p-4 pb-3 border-b">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Delays (last 7 days)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {delays.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground italic text-xs">
                No delays logged in the last 7 days.
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/30 text-muted-foreground font-semibold">
                    <th className="p-2.5 text-left">When</th>
                    <th className="p-2.5 text-left">Test / Chamber</th>
                    <th className="p-2.5 text-right">Delay</th>
                    <th className="p-2.5 text-left">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {delays.map((d) => (
                    <tr key={`delay-${d.id}`} className="hover:bg-muted/40 transition-colors">
                      <td className="p-2.5 text-muted-foreground whitespace-nowrap">
                        {new Date(d.logged_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </td>
                      <td className="p-2.5">
                        <span className="font-semibold text-foreground">{d.title}</span>
                        <div className="text-[10px] text-muted-foreground">{d.facility_name}</div>
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-rose-600">
                        +{d.delay_minutes}m
                      </td>
                      <td className="p-2.5 text-muted-foreground max-w-[180px] truncate" title={d.delay_reason}>
                        {d.delay_reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card className="border shadow-xs flex flex-col justify-between">
          <div>
            <CardHeader className="p-4 pb-3 border-b">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-primary" />
                <span>Quick Planning Actions</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <p className="text-muted-foreground">
                The Master Calendar allows drag-and-drop planning, cascade rescheduling, and viewing full week/month horizons.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link href="/calendar?mode=kinte">
                  <Button variant="outline" size="sm" className="w-full text-xs justify-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    <span>Kinte Calendar</span>
                  </Button>
                </Link>
                <Link href="/calendar?mode=hc">
                  <Button variant="outline" size="sm" className="w-full text-xs justify-start gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>H&amp;C Calendar</span>
                  </Button>
                </Link>
              </div>
            </CardContent>
          </div>

          <div className="p-4 border-t bg-muted/20 flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">Need to inspect test details or allot unscheduled tests?</span>
            <Link href="/calendar">
              <Button size="sm" className="text-xs">
                Go to Master Calendar →
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
