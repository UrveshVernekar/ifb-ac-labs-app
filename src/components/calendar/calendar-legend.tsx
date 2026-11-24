"use client";

import React from "react";

export function CalendarLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground pt-1">
      {/* Planned */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0 border border-[#16a34a] dark:border-[#10b981] bg-[repeating-linear-gradient(135deg,#dcfce7,#dcfce7_4px,#bbf7d0_4px,#bbf7d0_6px)] dark:bg-[repeating-linear-gradient(135deg,#064e3b,#064e3b_4px,#047857_4px,#047857_6px)]"
        />
        <span className="font-medium text-foreground">Planned</span>
      </span>

      {/* In progress */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{
            background: "#fde68a",
            border: "1.5px solid #d97706",
            boxShadow: "inset 3px 0 0 #d97706",
          }}
        />
        <span className="font-medium text-foreground">In progress</span>
      </span>

      {/* Completed */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{ background: "#16a34a", border: "1.5px solid #15803d" }}
        />
        <span className="font-medium text-foreground">Completed (? awaiting decision · ✓ OK · ✕ NG)</span>
      </span>

      {/* Delayed */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{ background: "#dc2626", border: "1.5px solid #991b1b" }}
        />
        <span className="font-medium text-foreground">Delayed</span>
      </span>

      {/* Overrun portion */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{
            background:
              "repeating-linear-gradient(135deg, #dc2626, #dc2626 3px, #f87171 3px, #f87171 6px)",
            border: "1.5px solid #b91c1c",
          }}
        />
        <span className="font-medium text-foreground">Overrun portion</span>
      </span>

      {/* Rescheduled */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{ background: "#fb923c", border: "1.5px solid #c2410c" }}
        />
        <span className="font-medium text-foreground">Rescheduled (special request)</span>
      </span>

      {/* Locked */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{
            background:
              "repeating-linear-gradient(45deg, #cbd5e1, #cbd5e1 3px, #e2e8f0 3px, #e2e8f0 6px)",
            border: "1.5px solid #64748b",
          }}
        />
        <span className="font-medium text-foreground">Locked (maintenance / shutdown)</span>
      </span>

      {/* Conflict */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{ border: "2px dashed #dc2626", background: "transparent" }}
        />
        <span className="font-medium text-foreground">Conflict</span>
      </span>

      {/* Parallel */}
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block w-4 h-2.5 rounded-xs shrink-0"
          style={{ background: "#6366f1" }}
        />
        <span className="font-medium text-foreground">∥ Parallel (L1+L2)</span>
      </span>
    </div>
  );
}
