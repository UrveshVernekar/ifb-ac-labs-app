"use client";

import React, { useEffect, useState } from "react";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { FormField } from "@/components/common/form/form-field";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useNotification } from "@/hooks/use-notification";

export interface EditTestTimeDialogProps {
  test: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function formatDuration(mins: number): string {
  const m = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem} min`;
  if (rem === 0) return `${h} h`;
  return `${h} h ${rem} min`;
}

export function EditTestTimeDialog({
  test,
  isOpen,
  onClose,
  onSuccess,
}: EditTestTimeDialogProps) {
  const { notify } = useNotification();
  const [runMinutes, setRunMinutes] = useState<string>("0");
  const [installMinutes, setInstallMinutes] = useState<string>("0");
  const [conditionMinutes, setConditionMinutes] = useState<string>("0");
  const [bufferMinutes, setBufferMinutes] = useState<string>("0");
  const [ikitApplicable, setIkitApplicable] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (test) {
      setRunMinutes(String(test.run_minutes ?? 0));
      setInstallMinutes(String(test.install_minutes ?? 0));
      setConditionMinutes(String(test.condition_minutes ?? 0));
      setBufferMinutes(String(test.buffer_minutes ?? 0));
      setIkitApplicable(Number(test.ikit_applicable) === 1);
    }
  }, [test, isOpen]);

  const totalMinutes =
    (Number(runMinutes) || 0) +
    (Number(installMinutes) || 0) +
    (Number(conditionMinutes) || 0) +
    (Number(bufferMinutes) || 0);

  const handleSubmit = async () => {
    if (!test?.id) return;

    const r = Number(runMinutes);
    const i = Number(installMinutes);
    const c = Number(conditionMinutes);
    const b = Number(bufferMinutes);

    if (
      [r, i, c, b].some((v) => !Number.isFinite(v) || v < 0 || !Number.isInteger(v))
    ) {
      notify(
        "WARNING",
        "Invalid Duration",
        "All durations must be non-negative whole numbers (in minutes)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/tests/${test.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          run_minutes: r,
          install_minutes: i,
          condition_minutes: c,
          buffer_minutes: b,
          ikit_applicable: ikitApplicable ? 1 : 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update test master time");
      }

      notify(
        "SUCCESS",
        "Test Master Updated",
        data.message || `Standard time updated for ${test.test_code}.`
      );
      onClose();
      onSuccess?.();
    } catch (err: any) {
      notify("ERROR", "Update Failed", err.message || "Failed to update test master time");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppDialog
      isOpen={isOpen}
      onClose={onClose}
      title={test ? `Edit Test Master — ${test.test_code}` : "Edit Test Master"}
      description={test?.test_name || "Update standard test duration, prep times, and I-Kit applicability."}
      size="md"
      primaryActionLabel="Save Changes"
      primaryActionDisabled={submitting}
      isLoading={submitting}
      onPrimaryAction={handleSubmit}
    >
      <div className="space-y-4 pt-1 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Standard Test Run Time (min)"
            description={`Preview: ${formatDuration(Number(runMinutes) || 0)}`}
            required
          >
            <Input
              type="number"
              min={0}
              step={5}
              value={runMinutes}
              onChange={(e) => setRunMinutes(e.target.value)}
              className="text-xs font-mono"
            />
          </FormField>

          <FormField
            label="Default Installation Time (min)"
            description={`Default: 0 min · ${formatDuration(Number(installMinutes) || 0)}`}
          >
            <Input
              type="number"
              min={0}
              step={5}
              value={installMinutes}
              onChange={(e) => setInstallMinutes(e.target.value)}
              className="text-xs font-mono"
            />
          </FormField>

          <FormField
            label="Default Conditioning Time (min)"
            description={`Default: 0 min · ${formatDuration(Number(conditionMinutes) || 0)}`}
          >
            <Input
              type="number"
              min={0}
              step={5}
              value={conditionMinutes}
              onChange={(e) => setConditionMinutes(e.target.value)}
              className="text-xs font-mono"
            />
          </FormField>

          <FormField
            label="Default Buffer Time (min)"
            description={`Default: 0 min · ${formatDuration(Number(bufferMinutes) || 0)}`}
          >
            <Input
              type="number"
              min={0}
              step={5}
              value={bufferMinutes}
              onChange={(e) => setBufferMinutes(e.target.value)}
              className="text-xs font-mono"
            />
          </FormField>
        </div>

        <label className="flex items-start gap-3 rounded-lg border bg-muted/20 p-3 cursor-pointer hover:bg-muted/40 transition-colors">
          <Checkbox
            checked={ikitApplicable}
            onCheckedChange={(checked) => setIkitApplicable(Boolean(checked))}
            className="mt-0.5"
          />
          <div className="space-y-0.5">
            <div className="font-semibold text-foreground">
              I-Kit Length Selection Applicable (3m / 15m)
            </div>
            <p className="text-[11px] text-muted-foreground">
              When enabled, requestors can select 3m, 15m, or both I-Kit lengths when raising a request for this test.
            </p>
          </div>
        </label>

        <div className="rounded-lg border bg-muted/30 p-3 flex items-center justify-between">
          <span className="text-muted-foreground font-medium">Total Default Planned Duration:</span>
          <span className="font-mono font-bold text-primary">
            {totalMinutes} min ({formatDuration(totalMinutes)})
          </span>
        </div>
      </div>
    </AppDialog>
  );
}
