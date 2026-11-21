import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

export interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  description?: string;
  icon?: LucideIcon;
  trend?: {
    value: string | number;
    label?: string;
    isPositive?: boolean;
  };
  color?: "default" | "primary" | "emerald" | "amber" | "rose" | "sky";
  onClick?: () => void;
}

export function StatsCard({
  title,
  value,
  subtitle,
  description,
  icon: Icon,
  trend,
  color = "default",
  onClick,
}: StatsCardProps) {
  const sub = subtitle || description;
  const iconBgs = {
    default: "bg-muted text-muted-foreground",
    primary: "bg-primary/10 text-primary",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };

  return (
    <Card
      onClick={onClick}
      className={`border shadow-2xs transition-all ${
        onClick ? "cursor-pointer hover:border-primary/40 hover:shadow-xs" : ""
      }`}
    >
      <CardContent className="p-4 flex items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground">{value}</span>
            {trend && (
              <span
                className={`text-xs font-semibold ${
                  trend.isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {trend.value}
              </span>
            )}
          </div>
          {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-lg shrink-0 ${iconBgs[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
