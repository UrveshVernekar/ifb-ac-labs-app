"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { StatsCard } from "@/components/common/layout/stats-card";
import { DataTable } from "@/components/common/data-table/data-table";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendModelOverview, ModelParametricTrend, ColumnConfig } from "@/types";
import {
  TrendingUp,
  Plus,
  Download,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowLeft,
  Activity,
  Zap,
  Gauge,
  Sliders,
} from "lucide-react";
import * as XLSX from "xlsx";

type ParamKey = "FL" | "HL" | "PC" | "ISEER" | "CSEC";

const PARAMS: { key: ParamKey; label: string; unit: string; description: string }[] = [
  { key: "FL", label: "Full Load Capacity", unit: "W", description: "100% cooling capacity under standard rating conditions" },
  { key: "HL", label: "Half Load Capacity", unit: "W", description: "50% part-load cooling capacity" },
  { key: "PC", label: "Power Consumption", unit: "W", description: "Total input electrical power at rated condition" },
  { key: "ISEER", label: "Energy Efficiency (ISEER)", unit: "Wh/Wh", description: "Indian Seasonal Energy Efficiency Ratio" },
  { key: "CSEC", label: "Seasonal Energy (CSEC)", unit: "kWh", description: "Cooling Seasonal Energy Consumption" },
];

export default function ModelTrendsPage() {
  const { currentLab, effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [models, setModels] = useState<TrendModelOverview[]>([]);
  const [allRecords, setAllRecords] = useState<ModelParametricTrend[]>([]);
  const [selectedModelCode, setSelectedModelCode] = useState<string | null>(null);
  const [activeParam, setActiveParam] = useState<ParamKey>("FL");
  const [isLoading, setIsLoading] = useState(true);

  // New Measurement Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formModelId, setFormModelId] = useState<number>(1);
  const [formParamKey, setFormParamKey] = useState<ParamKey>("FL");
  const [formValue, setFormValue] = useState<string>("");
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch trend data
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/trends?labId=${currentLab.id}`);
      if (!res.ok) throw new Error("Failed to fetch trend records");
      const data = await res.json();
      setModels(data.models || []);
      setAllRecords(data.records || []);
    } catch (err: any) {
      console.error(err);
      notify("ERROR", "Data Load Error", err.message || "Could not retrieve trends");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentLab.id]);

  // Selected Model Details
  const selectedModel = useMemo(
    () => models.find((m) => m.model_code === selectedModelCode) || null,
    [models, selectedModelCode]
  );

  // Filtered records for selected model
  const modelRecords = useMemo(() => {
    if (!selectedModelCode) return [];
    return allRecords.filter((r) => r.model_code === selectedModelCode);
  }, [allRecords, selectedModelCode]);

  // Specific parameter records
  const paramRecords = useMemo(() => {
    return modelRecords
      .filter((r) => r.param_key === activeParam)
      .sort((a, b) => new Date(a.tested_at).getTime() - new Date(b.tested_at).getTime());
  }, [modelRecords, activeParam]);

  // Check if a value is out of tolerance
  const isOutOfTolerance = (model: TrendModelOverview, pkey: ParamKey, val: number) => {
    const spec = model.specs[pkey];
    if (!spec) return false;
    if (spec.min !== null && val < spec.min) return true;
    if (spec.max !== null && val > spec.max) return true;
    return false;
  };

  // Submit New Measurement
  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formValue || isNaN(Number(formValue))) {
      notify("WARNING", "Validation Error", "Please enter a valid numeric measured value");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/trends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lab_id: currentLab.id,
          model_id: formModelId,
          param_key: formParamKey,
          measured_value: Number(formValue),
          tested_at: formDate,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to record measurement");
      }

      notify("SUCCESS", "Record Saved", `Successfully recorded ${formParamKey} measurement`);
      setIsModalOpen(false);
      setFormValue("");
      await fetchData();
    } catch (err: any) {
      console.error(err);
      notify("ERROR", "Submission Failed", err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export CSV/Excel
  const handleExportData = () => {
    const rowsToExport = modelRecords.map((r) => ({
      Model: r.model_code,
      Parameter: r.param_key,
      "Measured Value": r.measured_value,
      "Tested Date": new Date(r.tested_at).toLocaleDateString("en-IN"),
      "Request Reference": r.request_no || "Monthly verification",
    }));

    const worksheet = XLSX.utils.json_to_sheet(rowsToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Model_Trends");
    XLSX.writeFile(workbook, `IFB_Model_Trends_${selectedModelCode || "All"}.xlsx`);
    notify("SUCCESS", "Export Complete", "Trend dataset exported to Excel spreadsheet.");
  };

  // Render SVG Sparkline for Model Cards
  const renderSparkline = (pts: number[], width = 240, height = 48) => {
    if (!pts || pts.length < 2) {
      return (
        <div className="h-12 flex items-center justify-center text-[10px] text-muted-foreground">
          Insufficient data points
        </div>
      );
    }
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const range = max - min || 1;
    const padding = 6;
    const innerW = width - padding * 2;
    const innerH = height - padding * 2;

    const points = pts
      .map((val, idx) => {
        const x = padding + (idx / (pts.length - 1)) * innerW;
        const y = height - padding - ((val - min) / range) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    return (
      <svg className="w-full h-12 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
        <polyline
          fill="none"
          stroke="var(--color-primary, #dc2626)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {pts.map((val, idx) => {
          const x = padding + (idx / (pts.length - 1)) * innerW;
          const y = height - padding - ((val - min) / range) * innerH;
          return (
            <circle
              key={idx}
              cx={x}
              cy={y}
              r="2.5"
              fill="var(--color-primary, #dc2626)"
              className="hover:r-4 transition-all"
            />
          );
        })}
      </svg>
    );
  };

  // Render Detailed Trend Chart
  const renderDetailedChart = (records: ModelParametricTrend[], pkey: ParamKey) => {
    if (!selectedModel) return null;
    const spec = selectedModel.specs[pkey];
    if (!records.length) {
      return (
        <div className="h-64 flex flex-col items-center justify-center text-muted-foreground border rounded-lg bg-muted/10">
          <Activity className="h-8 w-8 mb-2 opacity-50" />
          <p className="text-xs">No historical measurements found for {pkey}</p>
        </div>
      );
    }

    const W = 760;
    const H = 260;
    const P = { l: 60, r: 40, t: 30, b: 40 };
    const iw = W - P.l - P.r;
    const ih = H - P.t - P.b;

    const values = records.map((r) => r.measured_value);
    if (spec.min !== null) values.push(spec.min);
    if (spec.max !== null) values.push(spec.max);

    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);
    const pad = (maxVal - minVal) * 0.15 || maxVal * 0.05 || 1;
    minVal -= pad;
    maxVal += pad;

    const getX = (idx: number) => P.l + (records.length === 1 ? iw / 2 : (idx / (records.length - 1)) * iw);
    const getY = (val: number) => P.t + ih - ((val - minVal) / (maxVal - minVal)) * ih;

    const linePoints = records
      .map((r, i) => `${getX(i).toFixed(1)},${getY(r.measured_value).toFixed(1)}`)
      .join(" ");

    // Grid lines (4 steps)
    const gridSteps = [0, 1, 2, 3, 4].map((step) => {
      const v = minVal + ((maxVal - minVal) * step) / 4;
      const y = getY(v);
      return { v, y };
    });

    return (
      <div className="w-full overflow-x-auto bg-card rounded-lg border p-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3 px-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <span className="h-3 w-3 rounded-full bg-primary inline-block" />
              Monthly Verification Trend
            </span>
            {spec.min !== null && (
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <span className="h-0.5 w-4 border-b border-dashed border-amber-600 inline-block" />
                Min Spec Limit (≥ {spec.min} {spec.unit})
              </span>
            )}
            {spec.max !== null && (
              <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                <span className="h-0.5 w-4 border-b border-dashed border-red-600 inline-block" />
                Max Spec Limit (≤ {spec.max} {spec.unit})
              </span>
            )}
          </div>
          <div className="text-[11px]">
            Baseline Rated: <b className="text-foreground">{spec.base} {spec.unit}</b>
          </div>
        </div>

        <svg className="w-full h-64 overflow-visible" viewBox={`0 0 ${W} ${H}`}>
          {/* Background grid */}
          {gridSteps.map((g, i) => (
            <g key={i}>
              <line x1={P.l} x2={W - P.r} y1={g.y} y2={g.y} stroke="currentColor" strokeOpacity="0.1" />
              <text x={P.l - 8} y={g.y + 4} textAnchor="end" className="text-[10px] fill-muted-foreground">
                {g.v >= 100 ? Math.round(g.v) : g.v.toFixed(2)}
              </text>
            </g>
          ))}

          {/* Min Spec Limit Line */}
          {spec.min !== null && (
            <g>
              <line
                x1={P.l}
                x2={W - P.r}
                y1={getY(spec.min)}
                y2={getY(spec.min)}
                stroke="#d97706"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text x={W - P.r + 5} y={getY(spec.min) + 3} className="text-[10px] fill-amber-600 font-medium">
                Min {spec.min}
              </text>
            </g>
          )}

          {/* Max Spec Limit Line */}
          {spec.max !== null && (
            <g>
              <line
                x1={P.l}
                x2={W - P.r}
                y1={getY(spec.max)}
                y2={getY(spec.max)}
                stroke="#dc2626"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text x={W - P.r + 5} y={getY(spec.max) + 3} className="text-[10px] fill-red-600 font-medium">
                Max {spec.max}
              </text>
            </g>
          )}

          {/* Trend Polyline */}
          <polyline
            fill="none"
            stroke="var(--color-primary, #dc2626)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />

          {/* Data Points */}
          {records.map((r, i) => {
            const x = getX(i);
            const y = getY(r.measured_value);
            const oot = isOutOfTolerance(selectedModel, pkey, r.measured_value);
            return (
              <g key={r.trend_id} className="cursor-pointer group">
                <circle
                  cx={x}
                  cy={y}
                  r={oot ? 5 : 4}
                  fill={oot ? "#dc2626" : "var(--color-primary, #dc2626)"}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {/* Tooltip / Label */}
                <title>
                  {`${new Date(r.tested_at).toLocaleDateString("en-IN")}: ${r.measured_value} ${spec.unit} (${
                    oot ? "OUT OF TOLERANCE" : "In spec"
                  })`}
                </title>
                {/* Date Label on Axis */}
                <text x={x} y={H - 12} textAnchor="middle" className="text-[10px] fill-muted-foreground">
                  {new Date(r.tested_at).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  // Detailed Table Columns
  const tableColumns: ColumnConfig<ModelParametricTrend>[] = useMemo(
    () => [
      {
        key: "tested_at",
        header: "Tested Date",
        sortable: true,
        render: (row) => (
          <div className="text-xs font-medium text-foreground">
            {new Date(row.tested_at).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        ),
      },
      {
        key: "param_key",
        header: "Parameter",
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.param_key}</span>
        ),
      },
      {
        key: "measured_value",
        header: "Measured Value",
        sortable: true,
        render: (row) => {
          const oot = selectedModel ? isOutOfTolerance(selectedModel, row.param_key, row.measured_value) : false;
          return (
            <div className={`font-mono text-xs font-bold ${oot ? "text-red-600 dark:text-red-400" : "text-foreground"}`}>
              {row.measured_value} {selectedModel?.specs[row.param_key]?.unit}
              {oot && <span className="ml-1.5 text-[10px] text-red-500 font-semibold">(OOT)</span>}
            </div>
          );
        },
      },
      {
        key: "request_no",
        header: "Test Requisition",
        render: (row) => (
          <span className="text-xs text-muted-foreground font-mono">
            {row.request_no || "Periodic Line Audit"}
          </span>
        ),
      },
    ],
    [selectedModel]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Model Performance Trends"
        subtitle={`Statistical Quality & Parametric Variance Monitoring · Multi-Lab Portal (${currentLab.lab_code})`}
        badge={{ label: "Restricted to QA HOD & Lab Incharge", variant: "secondary" }}
        actions={
          <div className="flex gap-2">
            {selectedModelCode && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => setSelectedModelCode(null)}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Models
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleExportData}
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel
            </Button>
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => {
                if (selectedModel) setFormModelId(selectedModel.id);
                setIsModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Record Measurement
            </Button>
          </div>
        }
      />

      {/* Overview View (When no model selected) */}
      {!selectedModelCode ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((model) => {
              // Extract FL points for sparkline
              const flPoints = allRecords
                .filter((r) => r.model_code === model.model_code && r.param_key === "FL")
                .map((r) => r.measured_value);

              return (
                <div
                  key={model.id}
                  onClick={() => setSelectedModelCode(model.model_code)}
                  className="bg-card border rounded-lg p-4 hover:border-primary/50 transition-all cursor-pointer shadow-2xs hover:shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-foreground">
                      {model.model_code}
                    </span>
                    {model.outOfToleranceCount > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                        <AlertCircle className="h-3 w-3" />
                        {model.outOfToleranceCount} OOT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        In Spec
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-muted-foreground truncate">{model.model_name}</div>

                  {/* Sparkline */}
                  <div className="bg-muted/20 p-2 rounded border">
                    <div className="text-[10px] text-muted-foreground mb-1">
                      Full Load Capacity Trend (12 Months)
                    </div>
                    {renderSparkline(flPoints)}
                  </div>

                  {/* Latest Metrics */}
                  {model.latest && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t text-[11px]">
                      <div>
                        <div className="text-muted-foreground">FL Capacity</div>
                        <div className="font-mono font-semibold text-foreground">
                          {model.latest.FL || "—"} W
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Power (PC)</div>
                        <div className="font-mono font-semibold text-foreground">
                          {model.latest.PC || "—"} W
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">ISEER</div>
                        <div className="font-mono font-semibold text-foreground">
                          {model.latest.ISEER || "—"}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Detailed Drill-Down View (When model selected) */
        selectedModel && (
          <div className="space-y-6">
            {/* Model Header Banner */}
            <div className="bg-card border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-foreground font-mono">
                    {selectedModel.model_code}
                  </h2>
                  <span className="text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground">
                    {selectedModel.entriesCount} audit records
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedModel.model_name}</p>
              </div>

              {/* Quick Param Tabs */}
              <div className="flex flex-wrap gap-1 bg-muted/40 p-1 rounded-md border">
                {PARAMS.map((p) => (
                  <Button
                    key={p.key}
                    variant={activeParam === p.key ? "default" : "ghost"}
                    size="sm"
                    className="h-8 text-xs font-medium"
                    onClick={() => setActiveParam(p.key)}
                  >
                    {p.key}
                  </Button>
                ))}
              </div>
            </div>

            {/* Main Interactive Chart */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {PARAMS.find((p) => p.key === activeParam)?.label} — Historical Variance Curve
                </h3>
                <span className="text-xs text-muted-foreground">
                  {PARAMS.find((p) => p.key === activeParam)?.description}
                </span>
              </div>
              {renderDetailedChart(paramRecords, activeParam)}
            </div>

            {/* Parameter Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {PARAMS.map((p) => {
                const spec = selectedModel.specs[p.key];
                const latestVal = selectedModel.latest ? (selectedModel.latest as any)[p.key] : null;
                const oot = latestVal ? isOutOfTolerance(selectedModel, p.key, latestVal) : false;

                return (
                  <div
                    key={p.key}
                    onClick={() => setActiveParam(p.key)}
                    className={`bg-card border rounded-lg p-3 cursor-pointer transition-all ${
                      activeParam === p.key ? "ring-2 ring-primary border-transparent" : "hover:border-primary/40"
                    }`}
                  >
                    <div className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>{p.key}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">{p.unit}</span>
                    </div>
                    <div className="text-base font-bold font-mono mt-1 text-foreground">
                      {latestVal ? `${latestVal}` : "—"}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      Spec: {spec.min !== null ? `≥ ${spec.min}` : ""} {spec.max !== null ? `≤ ${spec.max}` : ""}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recent Audit Entries Table */}
            <div className="bg-card border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Historical Records for {selectedModel.model_code}
                </h3>
              </div>
              <DataTable
                data={modelRecords}
                columns={tableColumns}
                pageSizeOptions={[10, 25, 50]}
                defaultPageSize={10}
                enableExport={true}
                exportFileName={`Trends_${selectedModel.model_code}`}
                searchPlaceholder="Filter records by date, param..."
                isLoading={isLoading}
              />
            </div>
          </div>
        )
      )}

      {/* Record Measurement Dialog */}
      <AppDialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Parametric Measurement Point"
        description="Enter routine periodic lab measurement or batch validation data point"
        maxWidth="max-w-md"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleSaveMeasurement}
            >
              {isSubmitting ? "Recording..." : "Save Record"}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveMeasurement} className="space-y-4 p-2 text-xs">
          <div>
            <label className="font-medium text-foreground block mb-1">Product AC Model</label>
            <select
              value={formModelId}
              onChange={(e) => setFormModelId(Number(e.target.value))}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.model_code} — {m.model_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-medium text-foreground block mb-1">Target Parameter</label>
            <select
              value={formParamKey}
              onChange={(e) => setFormParamKey(e.target.value as ParamKey)}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
            >
              {PARAMS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.key} ({p.label} - {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-medium text-foreground block mb-1">
              Measured Value ({PARAMS.find((p) => p.key === formParamKey)?.unit})
            </label>
            <Input
              type="number"
              step="any"
              placeholder="e.g. 5120.5"
              value={formValue}
              onChange={(e) => setFormValue(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div>
            <label className="font-medium text-foreground block mb-1">Test / Audit Date</label>
            <Input
              type="date"
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>
        </form>
      </AppDialog>
    </div>
  );
}
