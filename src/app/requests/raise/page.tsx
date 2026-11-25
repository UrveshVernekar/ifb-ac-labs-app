"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { FormField } from "@/components/common/form/form-field";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Send, Save, ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";

function RaiseRequestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftId = searchParams.get("draftId");

  const { user, activeLab } = useAuth();
  const { notify } = useNotification();

  const [loading, setLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState<boolean>(Boolean(draftId));
  const [draftNo, setDraftNo] = useState<string | null>(null);

  const [models, setModels] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);

  // Form State
  const [submissionType, setSubmissionType] = useState<"product" | "part">("product");
  const [modelId, setModelId] = useState<string>("");
  const [iduSerial, setIduSerial] = useState<string>("");
  const [oduSerial, setOduSerial] = useState<string>("");
  const [criticality, setCriticality] = useState<string>("Medium");
  const [needByDate, setNeedByDate] = useState<string>("");
  const [eventType, setEventType] = useState<string>("DV (Design)");
  const [purpose, setPurpose] = useState<string>("");
  const [changeDesc, setChangeDesc] = useState<string>("");
  const [reservationNo, setReservationNo] = useState<string>("");
  const [fullLoaded, setFullLoaded] = useState<"YES" | "NO">("YES");

  // Selected Tests State: Map of test_id -> { selected: boolean, ikit_length: string }
  const [selectedTests, setSelectedTests] = useState<Record<number, { selected: boolean; ikit_length: string }>>({});

  // Errors State
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchMasters() {
      try {
        const labId = activeLab?.id || 1;
        const [modelsRes, testsRes] = await Promise.all([
          fetch("/api/models"),
          fetch(`/api/tests?labId=${labId}`),
        ]);

        if (modelsRes.ok) {
          const m = await modelsRes.json();
          setModels(m);
          if (m.length > 0) setModelId((prev) => prev || String(m[0].id));
        }

        if (testsRes.ok) {
          const t = await testsRes.json();
          setTests(t);
        }
      } catch (err) {
        console.error("Failed to load masters:", err);
      }
    }
    fetchMasters();
  }, [activeLab]);

  // Load existing draft if draftId param is present
  useEffect(() => {
    if (!draftId) return;
    let isMounted = true;
    async function loadDraftData() {
      setDraftLoading(true);
      try {
        const res = await fetch(`/api/requests/${draftId}`);
        if (res.ok) {
          const d = await res.json();
          if (!isMounted) return;
          setDraftNo(d.request_no);
          if (d.submission_type) setSubmissionType(d.submission_type);
          if (d.model_id) setModelId(String(d.model_id));
          if (d.criticality) setCriticality(d.criticality);
          if (d.need_by_date) setNeedByDate(d.need_by_date.slice(0, 10));
          if (d.event_type) setEventType(d.event_type);
          if (d.purpose) setPurpose(d.purpose);
          if (d.change_desc) setChangeDesc(d.change_desc);
          if (d.reservation_no) setReservationNo(d.reservation_no);
          if (d.full_loaded) setFullLoaded(d.full_loaded);

          if (Array.isArray(d.serials) && d.serials.length > 0) {
            const idu = d.serials.find((s: any) => s.unit_type === "IDU");
            const odu = d.serials.find((s: any) => s.unit_type === "ODU");
            if (idu?.serial_no) setIduSerial(idu.serial_no);
            if (odu?.serial_no) setOduSerial(odu.serial_no);
          }

          if (Array.isArray(d.items) && d.items.length > 0) {
            const selMap: Record<number, { selected: boolean; ikit_length: string }> = {};
            d.items.forEach((item: any) => {
              selMap[item.test_id] = {
                selected: true,
                ikit_length: item.ikit_length || "3.0m",
              };
            });
            setSelectedTests(selMap);
          }
        }
      } catch (err) {
        console.error("Failed to load draft data:", err);
      } finally {
        if (isMounted) setDraftLoading(false);
      }
    }
    loadDraftData();
    return () => {
      isMounted = false;
    };
  }, [draftId]);

  // Group tests by category
  const groupedTests = React.useMemo(() => {
    const groups: Record<string, any[]> = {};
    tests.forEach((t) => {
      const cat = t.category_name || "General";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(t);
    });
    return groups;
  }, [tests]);

  // Collapsible categories state (empty = all expanded by default)
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const toggleCategoryCollapse = (catName: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catName]: !prev[catName],
    }));
  };

  const areAllCollapsed = React.useMemo(() => {
    const cats = Object.keys(groupedTests);
    return cats.length > 0 && cats.every((c) => collapsedCategories[c]);
  }, [groupedTests, collapsedCategories]);

  const toggleAllCollapse = () => {
    const cats = Object.keys(groupedTests);
    if (areAllCollapsed) {
      setCollapsedCategories({});
    } else {
      const allCollapsed: Record<string, boolean> = {};
      cats.forEach((c) => (allCollapsed[c] = true));
      setCollapsedCategories(allCollapsed);
    }
  };

  const handleCategorySelectAll = (catTests: any[], select: boolean) => {
    setSelectedTests((prev) => {
      const next = { ...prev };
      catTests.forEach((t) => {
        if (select) {
          next[t.id] = { selected: true, ikit_length: prev[t.id]?.ikit_length || "3.0m" };
        } else {
          delete next[t.id];
        }
      });
      return next;
    });
  };

  const handleTestToggle = (testId: number) => {
    setSelectedTests((prev) => {
      const current = prev[testId];
      if (current?.selected) {
        const copy = { ...prev };
        delete copy[testId];
        return copy;
      } else {
        return {
          ...prev,
          [testId]: { selected: true, ikit_length: "3.0m" },
        };
      }
    });
  };

  const handleIkitChange = (testId: number, length: string) => {
    setSelectedTests((prev) => ({
      ...prev,
      [testId]: { ...(prev[testId] || { selected: true }), ikit_length: length },
    }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!modelId) newErrors.modelId = "Please select a product model";
    if (!purpose.trim()) newErrors.purpose = "Requisition purpose is required";
    if (Object.keys(selectedTests).length === 0) {
      newErrors.tests = "Please select at least one test to perform";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (isDraft: boolean) => {
    if (!isDraft && !validate()) {
      notify({
        type: "WARNING",
        title: "Validation Incomplete",
        message: "Please complete all mandatory fields before submitting.",
      });
      return;
    }

    setLoading(true);
    try {
      const serials = [];
      if (iduSerial.trim()) serials.push({ unit_type: "IDU", serial_no: iduSerial.trim() });
      if (oduSerial.trim()) serials.push({ unit_type: "ODU", serial_no: oduSerial.trim() });

      const testItems = Object.entries(selectedTests).map(([tid, val]) => ({
        test_id: Number(tid),
        ikit_length: val.ikit_length,
      }));

      if (draftId) {
        const payload = {
          action: isDraft ? "update_draft" : "submit_draft",
          userId: user?.id || 1,
          criticality,
          need_by_date: needByDate || null,
          submission_type: submissionType,
          model_id: Number(modelId),
          reservation_no: reservationNo || null,
          event_type: eventType,
          change_desc: changeDesc || null,
          purpose,
          full_loaded: fullLoaded,
          serials,
          tests: testItems,
        };

        const res = await fetch(`/api/requests/${draftId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errJson = await res.json();
          throw new Error(errJson.error || (isDraft ? "Failed to save draft" : "Failed to submit draft"));
        }

        notify({
          type: "SUCCESS",
          title: isDraft ? "Draft Saved" : "Requisition Submitted",
          message: isDraft
            ? `Draft ${draftNo || ""} successfully updated.`
            : `Requisition ${draftNo || ""} successfully submitted and routed for stage-gate approvals.`,
        });

        router.push(isDraft ? `/requests/${draftId}` : "/requests");
      } else {
        const payload = {
          lab_id: activeLab?.id || 1,
          requestor_id: user?.id || 1,
          criticality,
          need_by_date: needByDate || null,
          submission_type: submissionType,
          model_id: Number(modelId),
          reservation_no: reservationNo || null,
          event_type: eventType,
          change_desc: changeDesc || null,
          purpose,
          full_loaded: fullLoaded,
          is_draft: isDraft,
          serials,
          tests: testItems,
        };

        const res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errJson = await res.json();
          throw new Error(errJson.error || "Failed to create request");
        }

        const json = await res.json();
        const createdId = json.id || json.request_id;

        notify({
          type: "SUCCESS",
          title: isDraft ? "Draft Saved" : "Requisition Submitted",
          message: `Request ${json.request_no} successfully recorded in ${activeLab?.lab_name}.`,
        });

        router.push(isDraft ? (createdId ? `/requests/${createdId}` : "/requests") : "/requests");
      }
    } catch (err: any) {
      console.error(err);
      notify({
        type: "ERROR",
        title: "Submission Error",
        message: err.message || "An unexpected error occurred",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 mx-auto pb-12">
      <PageHeader
        title={draftId ? (draftNo ? `Edit Draft Requisition (${draftNo})` : "Edit Draft Requisition") : "Raise Test Requisition"}
        description={draftId ? "Review or edit requisition parameters and submit officially to initiate approvals." : `Submit a new laboratory test requisition to ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Test Requests", href: "/requests" },
          { label: draftId ? "Edit Draft" : "Raise Requisition" },
        ]}
        actions={
          <Link href={draftId ? `/requests/${draftId}` : "/requests"}>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{draftId ? "Back to Requisition" : "Back to Requests"}</span>
            </Button>
          </Link>
        }
      />

      {draftId && (
        <div className="bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg p-3.5 flex items-center justify-between text-xs text-blue-900 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              Editing draft <strong className="font-mono">{draftNo || `#${draftId}`}</strong>. When ready, click <strong>Submit Requisition</strong> to officially start stage-gate approvals.
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-blue-700 hover:text-blue-900 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
            onClick={() => router.push(`/requests/${draftId}`)}
          >
            View Details
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form Inputs */}
        <div className="md:col-span-2 space-y-6">
          {/* Card 1: Requisition Overview & Product */}
          <Card className="border shadow-2xs">
            <CardHeader className="p-4 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold">1. Product & Unit Identification</CardTitle>
              <CardDescription className="text-xs">
                Select product model and enter sample serial numbers
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Product Model" required error={errors.modelId}>
                  <Select value={modelId} onValueChange={(v) => setModelId(v || "")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Model...">
                        {(val) => {
                          if (!val) return "Select Model...";
                          const m = models.find((item) => String(item.id) === String(val));
                          return m ? `${m.model_name} (${m.model_code})` : val;
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {models.map((m) => (
                        <SelectItem key={m.id} value={String(m.id)} className="text-xs">
                          {m.model_name} ({m.model_code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Requisition Criticality" required>
                  <Select value={criticality} onValueChange={(v) => setCriticality(v || "Medium")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Criticality..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low" className="text-xs">Low</SelectItem>
                      <SelectItem value="Medium" className="text-xs">Medium</SelectItem>
                      <SelectItem value="High" className="text-xs">High</SelectItem>
                      <SelectItem value="Urgent" className="text-xs">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="IDU Serial Number" description="Indoor unit barcode/serial">
                  <Input
                    placeholder="e.g. IN2401829"
                    value={iduSerial}
                    onChange={(e) => setIduSerial(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>

                <FormField label="ODU Serial Number" description="Outdoor unit barcode/serial">
                  <Input
                    placeholder="e.g. OU5104921"
                    value={oduSerial}
                    onChange={(e) => setOduSerial(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Warehouse Reservation No." description="Store reservation voucher">
                  <Input
                    placeholder="e.g. UR-7492"
                    value={reservationNo}
                    onChange={(e) => setReservationNo(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>

                <FormField label="Target Delivery Date (Need-By)">
                  <Input
                    type="date"
                    value={needByDate}
                    onChange={(e) => setNeedByDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Engineering Context & Purpose */}
          <Card className="border shadow-2xs">
            <CardHeader className="p-4 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold">2. Purpose & Engineering Context</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Development Event" required>
                  <Select value={eventType} onValueChange={(v) => setEventType(v || "DV (Design)")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Event...">
                        {(val) => {
                          const map: Record<string, string> = {
                            CI: "CI (Continuous Improvement)",
                            "DV (Design)": "DV (Design Validation)",
                            PV: "PV (Production Validation)",
                            "Design Change (ECN)": "Design Change (ECN)",
                            "Alternate Supplier": "Alternate Supplier",
                            Routine: "Routine Audit",
                            Other: "Other",
                          };
                          return map[val] || val;
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CI" className="text-xs">CI (Continuous Improvement)</SelectItem>
                      <SelectItem value="DV (Design)" className="text-xs">DV (Design Validation)</SelectItem>
                      <SelectItem value="PV" className="text-xs">PV (Production Validation)</SelectItem>
                      <SelectItem value="Design Change (ECN)" className="text-xs">Design Change (ECN)</SelectItem>
                      <SelectItem value="Alternate Supplier" className="text-xs">Alternate Supplier</SelectItem>
                      <SelectItem value="Routine" className="text-xs">Routine Audit</SelectItem>
                      <SelectItem value="Other" className="text-xs">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Full Loaded Sample">
                  <Select value={fullLoaded} onValueChange={(v) => setFullLoaded((v as "YES" | "NO") || "YES")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue>
                        {(val) => (val === "NO" ? "NO - Incomplete assembly" : "YES - Full loaded unit")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YES" className="text-xs">YES - Full loaded unit</SelectItem>
                      <SelectItem value="NO" className="text-xs">NO - Incomplete assembly</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              <FormField label="Requisition Purpose" required error={errors.purpose}>
                <Input
                  placeholder="e.g. Design validation of new 1.5 T platform with ECN-118 condenser"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="h-9 text-xs"
                />
              </FormField>

              <FormField label="Engineering Changes Description" description="Details of modified components or software">
                <Textarea
                  placeholder="Describe ECN modifications, new supplier parts, or structural changes..."
                  value={changeDesc}
                  onChange={(e) => setChangeDesc(e.target.value)}
                  className="text-xs min-h-[70px]"
                />
              </FormField>
            </CardContent>
          </Card>

          {/* Card 3: Test Catalog Selection */}
          <Card className="border shadow-2xs">
            <CardHeader className="p-4 border-b bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold">3. Select Tests to Execute</CardTitle>
                <CardDescription className="text-xs">
                  Pick required tests from the laboratory catalog and configure I-Kit length
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-primary">
                  {Object.keys(selectedTests).length} test(s) selected
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={toggleAllCollapse}
                    className="h-7 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    {areAllCollapsed ? (
                      <>
                        <ChevronDown className="h-3.5 w-3.5 mr-1" />
                        Expand all
                      </>
                    ) : (
                      <>
                        <ChevronRight className="h-3.5 w-3.5 mr-1" />
                        Collapse all
                      </>
                    )}
                  </Button>

                  {Object.keys(selectedTests).length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedTests({})}
                      className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      Clear all
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-4">
              {errors.tests && (
                <div className="p-2.5 rounded-md bg-destructive/10 text-destructive text-xs font-medium">
                  {errors.tests}
                </div>
              )}

              {Object.entries(groupedTests).map(([catName, catTests]) => {
                const isCollapsed = Boolean(collapsedCategories[catName]);
                const selectedCount = catTests.filter((t) => selectedTests[t.id]?.selected).length;
                const allSelected = selectedCount === catTests.length && catTests.length > 0;

                return (
                  <div key={catName} className="border rounded-lg overflow-hidden transition-all bg-card">
                    {/* Collapsible Header */}
                    <div
                      onClick={() => toggleCategoryCollapse(catName)}
                      className="flex items-center justify-between p-3 bg-muted/40 hover:bg-muted/70 transition-all cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2">
                        {isCollapsed ? (
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform" />
                        )}
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                          {catName}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">({catTests.length})</span>
                        {selectedCount > 0 && (
                          <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground shadow-2xs">
                            {selectedCount} selected
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCategorySelectAll(catTests, !allSelected)}
                          className="h-7 text-[11px] px-2.5 font-semibold gap-1.5 bg-background shadow-2xs"
                        >
                          <Checkbox
                            checked={allSelected}
                            className="pointer-events-none size-3.5"
                          />
                          <span>{allSelected ? "Deselect category" : "Select all in category"}</span>
                        </Button>
                      </div>
                    </div>

                    {/* Test items list */}
                    {!isCollapsed && (
                      <div className="p-3 border-t space-y-2">
                        {catTests.map((t) => {
                          const isSelected = Boolean(selectedTests[t.id]?.selected);
                          return (
                            <div
                              key={t.id}
                              className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${isSelected
                                  ? "border-primary/50 bg-primary/5 dark:bg-primary/10"
                                  : "border-border hover:bg-muted/30"
                                }`}
                            >
                              <div className="flex items-start gap-2.5 flex-1 pr-3">
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => handleTestToggle(t.id)}
                                  className="mt-0.5"
                                />
                                <div className="text-xs">
                                  <span className="font-semibold text-foreground">
                                    {t.test_code} · {t.test_name}
                                  </span>
                                  <div className="text-[11px] text-muted-foreground flex items-center gap-3 mt-0.5">
                                    <span>Duration: {t.run_minutes} min</span>
                                    {t.test_condition && <span>Condition: {t.test_condition}</span>}
                                  </div>
                                </div>
                              </div>

                              {/* I-Kit Selection if applicable */}
                              {isSelected && t.ikit_applicable === 1 && (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] text-muted-foreground">I-Kit:</span>
                                  <Select
                                    value={selectedTests[t.id]?.ikit_length || "3.0m"}
                                    onValueChange={(val) => handleIkitChange(t.id, val || "3.0m")}
                                  >
                                    <SelectTrigger className="h-7 w-20 text-[11px]">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="3.0m" className="text-xs">3.0m</SelectItem>
                                      <SelectItem value="5.0m" className="text-xs">5.0m</SelectItem>
                                      <SelectItem value="7.5m" className="text-xs">7.5m</SelectItem>
                                      <SelectItem value="10.0m" className="text-xs">10.0m</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Summary & Actions Sidebar */}
        <div className="space-y-4">
          <Card className="border shadow-2xs sticky top-20">
            <CardHeader className="p-4 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold">Submission Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Target Laboratory:</span>
                  <span className="font-semibold text-foreground">{activeLab?.lab_code}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Product Model:</span>
                  <span className="font-semibold text-foreground truncate max-w-[140px] text-right" title={models.find((m) => String(m.id) === String(modelId))?.model_name}>
                    {models.find((m) => String(m.id) === String(modelId))?.model_name || "—"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Requestor:</span>
                  <span className="font-medium text-foreground">{user?.full_name || "—"}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Criticality:</span>
                  <span className="font-medium text-foreground">{criticality}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Selected Tests:</span>
                  <span className="font-bold text-primary">{Object.keys(selectedTests).length}</span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <Button
                  onClick={() => handleSubmit(false)}
                  disabled={loading || draftLoading}
                  className="w-full gap-2 text-xs shadow-xs"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>{draftId ? "Submit Requisition" : "Submit Requisition"}</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => handleSubmit(true)}
                  disabled={loading || draftLoading}
                  className="w-full gap-2 text-xs"
                >
                  <Save className="h-4 w-4" />
                  <span>{draftId ? "Save Draft Changes" : "Save Draft"}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function RaiseRequestPage() {
  return (
    <React.Suspense
      fallback={
        <div className="h-96 flex items-center justify-center text-xs text-muted-foreground">
          Loading requisition form...
        </div>
      }
    >
      <RaiseRequestContent />
    </React.Suspense>
  );
}
