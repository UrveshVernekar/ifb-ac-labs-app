"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNotification } from "@/hooks/use-notification";
import { useAuth } from "@/hooks/use-auth";
import { parseIstDate, toIstDateString } from "@/lib/date";
import { RequestDetail } from "@/types";
import { Edit3, ShieldAlert, Check } from "lucide-react";

interface EditRequestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  request: RequestDetail;
  onSuccess: () => void;
}

export function EditRequestDialog({
  isOpen,
  onClose,
  request,
  onSuccess,
}: EditRequestDialogProps) {
  const { notify } = useNotification();
  const { user } = useAuth();

  const [needByDate, setNeedByDate] = useState(() => {
    if (!request.need_by_date) return "";
    const parsed = parseIstDate(request.need_by_date);
    return isNaN(parsed.getTime()) ? "" : toIstDateString(parsed);
  });
  const [criticality, setCriticality] = useState(request.criticality || "Medium");
  const [purpose, setPurpose] = useState(request.purpose || "");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit_request",
          need_by_date: needByDate ? `${needByDate} 23:59:59` : undefined,
          criticality,
          purpose,
          comment: comment.trim(),
          userId: user?.id || 1,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to edit request");
      }

      notify(
        "SUCCESS",
        "Request Updated",
        "Parameters updated and logged as an Incharge administrative override."
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      notify("ERROR", "Update Failed", err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-background border shadow-2xl rounded-xl">
        <div className="px-6 py-4 border-b bg-card">
          <DialogTitle className="text-base font-bold text-foreground font-mono flex items-center gap-2">
            <Edit3 className="h-4 w-4 text-primary" />
            Edit request · <span className="text-amber-600 text-xs font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900">Incharge override</span>
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Modify target need-by date, criticality level, or operational purpose
          </p>
        </div>

        <div className="p-6 space-y-3.5 text-xs">
          <div>
            <label className="text-muted-foreground font-medium">Need-by Date</label>
            <Input
              type="date"
              value={needByDate}
              onChange={(e) => setNeedByDate(e.target.value)}
              className="h-8 mt-1 text-xs"
            />
          </div>

          <div>
            <label className="text-muted-foreground font-medium">Criticality</label>
            <select
              value={criticality}
              onChange={(e) => setCriticality(e.target.value as any)}
              className="h-8 mt-1 w-full border rounded px-2 bg-background text-foreground text-xs"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div>
            <label className="text-muted-foreground font-medium">Test Purpose</label>
            <Textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="mt-1 text-xs resize-none"
              rows={3}
            />
          </div>

          <div>
            <label className="text-muted-foreground font-medium">Reason for Change</label>
            <Input
              placeholder="Why are these parameters being modified?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="h-8 mt-1 text-xs"
            />
          </div>
        </div>

        <div className="px-6 py-3.5 border-t bg-card flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5"
            disabled={isSubmitting}
            onClick={handleSubmit}
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
