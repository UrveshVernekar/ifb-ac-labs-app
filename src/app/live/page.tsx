"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Play, Clock, AlertTriangle, UserCheck } from "lucide-react";

export default function LiveStatusPage() {
  const { activeLab } = useAuth();
  const [facilities, setFacilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const labId = activeLab?.id || 1;
      const res = await fetch(`/api/dashboard?labId=${labId}`);
      if (res.ok) {
        const json = await res.json();
        setFacilities(json.facilities || []);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Chamber & Station Monitor"
        description={`Real-time testing surveillance and execution progress across all facilities in ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Live Lab Status" }]}
        actions={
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
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {facilities.map((fac, idx) => {
          const isRunning = fac.block_status === "inprogress";
          return (
            <Card
              key={`live-fac-${fac.facility_id}-${fac.block_id ?? idx}`}
              className={`border shadow-xs transition-all overflow-hidden ${
                isRunning
                  ? "border-emerald-500/50 bg-card"
                  : "border-border bg-card/60"
              }`}
            >
              <div
                className={`h-1.5 w-full ${
                  isRunning ? "bg-emerald-500 animate-pulse" : "bg-muted"
                }`}
              />

              <CardHeader className="p-4 pb-3 flex flex-row items-center justify-between border-b">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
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

              <CardContent className="p-4 space-y-4 text-xs">
                {isRunning ? (
                  <>
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Active Test
                      </span>
                      <p className="font-bold text-sm text-foreground">{fac.test_name}</p>
                      <p className="text-muted-foreground text-xs">{fac.request_no}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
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
                        <span>Tech: <strong>{fac.technician_name || "—"}</strong></span>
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
                  <div className="py-8 text-center text-muted-foreground italic">
                    <p>Chamber is currently idle and ready for new test allotment.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
