"use client";

import React from "react";
import { UnscheduledTestItem } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Layers, CalendarPlus } from "lucide-react";

interface UnscheduledTrayProps {
  items: UnscheduledTestItem[];
  onAllotAll?: (requestId: number, items: UnscheduledTestItem[]) => void;
  onAllotItem?: (item: UnscheduledTestItem) => void;
}

export function UnscheduledTray({ items, onAllotAll, onAllotItem }: UnscheduledTrayProps) {
  // Group items by request_no
  const grouped = items.reduce((acc, it) => {
    const key = it.request_no;
    if (!acc[key]) {
      acc[key] = {
        requestId: it.request_id,
        requestNo: it.request_no,
        modelCode: it.model_code || "Unknown SKU",
        tests: [],
      };
    }
    acc[key].tests.push(it);
    return acc;
  }, {} as Record<string, { requestId: number; requestNo: string; modelCode: string; tests: UnscheduledTestItem[] }>);

  const groupList = Object.values(grouped);

  return (
    <div className="card bg-card border rounded-lg shadow-2xs overflow-hidden flex flex-col max-h-[calc(100vh-220px)]">
      <div className="p-3.5 border-b flex items-center justify-between bg-muted/40">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h3 className="font-bold text-sm text-foreground">Unscheduled tests</h3>
        </div>
        <Badge variant="secondary" className="bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-mono text-xs">
          {items.length}
        </Badge>
      </div>

      <div className="p-3 overflow-y-auto space-y-4 text-xs flex-1">
        {groupList.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground italic text-xs">
            <p>No unscheduled tests.</p>
            <p className="text-[11px] mt-1 text-muted-foreground/80">Received & approved requests will appear here for calendar planning.</p>
          </div>
        ) : (
          groupList.map((grp) => (
            <div key={grp.requestNo} className="space-y-2 border-b pb-3 last:border-b-0 last:pb-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-foreground truncate text-[11px]">
                  {grp.requestNo.split("/").slice(-2).join("/")} · <span className="font-mono text-muted-foreground">{grp.modelCode}</span>
                </span>
                {onAllotAll && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onAllotAll(grp.requestId, grp.tests)}
                    className="h-6 px-2 text-[10px] text-primary hover:text-primary hover:bg-primary/10 gap-1"
                  >
                    <CalendarPlus className="h-3 w-3" />
                    <span>Allot all</span>
                  </Button>
                )}
              </div>

              <div className="space-y-1.5">
                {grp.tests.map((t) => {
                  const hours = Math.floor(t.total_duration_minutes / 60);
                  const mins = t.total_duration_minutes % 60;
                  const durStr = `${hours > 0 ? `${hours} h ` : ""}${mins > 0 ? `${mins} min` : hours === 0 ? "0 min" : ""}`;

                  return (
                    <div
                      key={t.item_id}
                      onClick={() => onAllotItem?.(t)}
                      className="p-2 rounded border bg-card/60 hover:bg-muted/70 hover:border-primary/40 cursor-pointer transition-colors space-y-0.5"
                    >
                      <p className="font-medium text-foreground text-[11px] leading-tight">
                        {t.test_name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {durStr} block · default {t.capable_facilities ? (t.capable_facilities.includes("K") && !t.capable_facilities.includes("H") ? "Kinte" : t.capable_facilities.includes("H") && !t.capable_facilities.includes("K") ? "H&C" : t.capable_facilities) : "H&C"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
