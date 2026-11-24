"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNotification } from "@/hooks/use-notification";
import { useAuth } from "@/hooks/use-auth";
import { RequestDetail } from "@/types";
import {
  PlusCircle,
  Search,
  Clock,
  ShieldAlert,
  Check,
  Send,
  Info,
} from "lucide-react";

interface AddEditTestsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  request: RequestDetail;
  onSuccess: () => void;
}

interface MasterTest {
  id: number;
  test_code: string;
  test_name: string;
  category_name: string;
  total_duration_minutes?: number;
  run_minutes: number;
  install_minutes: number;
  condition_minutes: number;
  buffer_minutes: number;
}

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function AddEditTestsDialog({
  isOpen,
  onClose,
  request,
  onSuccess,
}: AddEditTestsDialogProps) {
  const { notify } = useNotification();
  const { user } = useAuth();

  const [masterTests, setMasterTests] = useState<MasterTest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTestIds, setSelectedTestIds] = useState<number[]>([]);
  const [approvalPic, setApprovalPic] = useState<"HOD" | "HOD+RD">("HOD");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set of test IDs already present on this request
  const existingTestIds = useMemo(() => {
    return new Set(request.items.map((i) => i.test_id));
  }, [request.items]);

  useEffect(() => {
    if (!isOpen) return;

    setIsLoading(true);
    setSearchQuery("");
    setSelectedTestIds([]);
    setApprovalPic("HOD");
    setComment("");

    fetch("/api/tests")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setMasterTests(data);
        }
      })
      .catch((err) => console.error("Error fetching master tests:", err))
      .finally(() => setIsLoading(false));
  }, [isOpen]);

  // Filter tests by search query
  const filteredTests = useMemo(() => {
    if (!searchQuery.trim()) return masterTests;
    const q = searchQuery.toLowerCase();
    return masterTests.filter(
      (t) =>
        t.test_code.toLowerCase().includes(q) ||
        t.test_name.toLowerCase().includes(q) ||
        (t.category_name && t.category_name.toLowerCase().includes(q))
    );
  }, [masterTests, searchQuery]);

  const handleToggleTest = (testId: number) => {
    if (existingTestIds.has(testId)) return;
    setSelectedTestIds((prev) =>
      prev.includes(testId) ? prev.filter((id) => id !== testId) : [...prev, testId]
    );
  };

  const handleSubmit = async () => {
    if (selectedTestIds.length === 0) {
      notify("WARNING", "No Tests Selected", "Please select at least one new test to add.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_tests",
          tids: selectedTestIds,
          pic: approvalPic,
          comment: comment.trim(),
          userId: user?.id || 1,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to add tests");
      }

      notify(
        "SUCCESS",
        "Tests Added — Sent for Re-Approval",
        `Added ${selectedTestIds.length} test(s). The request is now awaiting authorization by ${
          approvalPic === "HOD+RD" ? "QA HOD & R&D Engineer" : "QA HOD"
        }.`
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      notify("ERROR", "Action Failed", err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-background border shadow-2xl rounded-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b bg-card">
          <DialogTitle className="text-base font-bold text-foreground font-mono flex items-center gap-2">
            <PlusCircle className="h-4 w-4 text-primary" />
            Add / edit tests · {request.request_no}
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Modify requisition test scope and trigger stage-gate re-approval
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Informative notice */}
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2">
            <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong>Re-approval required:</strong> Adding tests sends the request back for re-approval. Already-planned tests keep running; newly added tests can be scheduled on chambers once re-approved.
            </div>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tests by name, code or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          {/* Tests Checklist */}
          <div className="border rounded-lg max-h-60 overflow-y-auto divide-y divide-border bg-card">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Loading test library...
              </div>
            ) : filteredTests.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No matching test procedures found.
              </div>
            ) : (
              filteredTests.map((test) => {
                const isAlreadyAdded = existingTestIds.has(test.id);
                const isChecked = isAlreadyAdded || selectedTestIds.includes(test.id);
                const durMin =
                  test.total_duration_minutes ||
                  test.run_minutes +
                    test.install_minutes +
                    test.condition_minutes +
                    test.buffer_minutes;

                return (
                  <label
                    key={test.id}
                    className={`flex items-center justify-between p-2.5 text-xs transition-colors cursor-pointer ${
                      isAlreadyAdded
                        ? "bg-muted/30 cursor-not-allowed opacity-60"
                        : isChecked
                        ? "bg-primary/5"
                        : "hover:bg-muted/10"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isAlreadyAdded}
                        onChange={() => handleToggleTest(test.id)}
                        className="rounded border-input text-primary focus:ring-primary h-4 w-4"
                      />
                      <div>
                        <span className="font-semibold text-foreground">
                          {test.test_code}. {test.test_name}
                        </span>
                        {isAlreadyAdded && (
                          <span className="ml-2 text-[10px] font-bold text-muted-foreground uppercase bg-muted px-1.5 py-0.5 rounded">
                            On request
                          </span>
                        )}
                        <div className="text-[10px] text-muted-foreground">
                          {test.category_name}
                        </div>
                      </div>
                    </div>

                    <span className="font-mono text-muted-foreground text-[11px] shrink-0">
                      {formatMinutes(durMin)}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          {/* Re-approval Mode Selection */}
          <div className="space-y-1.5 pt-2">
            <label className="text-xs font-semibold text-foreground">
              Re-approval by (Authority selected by Incharge)
            </label>
            <div className="flex items-center gap-6 text-xs text-foreground pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="radio"
                  name="atPic"
                  value="HOD"
                  checked={approvalPic === "HOD"}
                  onChange={() => setApprovalPic("HOD")}
                  className="text-primary focus:ring-primary h-4 w-4"
                />
                <span>QA HOD only</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="radio"
                  name="atPic"
                  value="HOD+RD"
                  checked={approvalPic === "HOD+RD"}
                  onChange={() => setApprovalPic("HOD+RD")}
                  className="text-primary focus:ring-primary h-4 w-4"
                />
                <span>QA HOD + R&D Engineer</span>
              </label>
            </div>
          </div>

          {/* Comment / Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Justification Comment
            </label>
            <Input
              placeholder="Why are tests being added? (e.g. Customer audit needs anechoic noise data)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t bg-card flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            {selectedTestIds.length} new test(s) selected
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-1.5 shadow-xs"
              disabled={selectedTestIds.length === 0 || isSubmitting}
              onClick={handleSubmit}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Add & send for re-approval</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
