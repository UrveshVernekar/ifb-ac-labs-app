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
import { Loader2, Send, Save, ArrowLeft, ChevronDown, ChevronRight, Paperclip, Trash2, Upload } from "lucide-react";
import Link from "next/link";

function RaiseRequestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftId = searchParams.get("draftId");

  const { user, activeLab, effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [loading, setLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState<boolean>(Boolean(draftId));
  const [draftNo, setDraftNo] = useState<string | null>(null);

  const [models, setModels] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [rdApprovers, setRdApprovers] = useState<any[]>([]);
  const [rdApproverId, setRdApproverId] = useState<string>("");
  const [draftState, setDraftState] = useState<string>("DRAFT");
  const [existingAttachments, setExistingAttachments] = useState<any[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Form State
  const [submissionType, setSubmissionType] = useState<"product" | "part">("product");
  const [isAdvanceRequest, setIsAdvanceRequest] = useState<boolean>(false);
  const [arNotifyMethod, setArNotifyMethod] = useState<"manual" | "auto">("manual");
  const [arNotifyDays, setArNotifyDays] = useState<"3" | "5" | "7">("3");
  const [modelNo, setModelNo] = useState<string>("");
  const [modelName, setModelName] = useState<string>("");
  const [sampleCount, setSampleCount] = useState<number>(1);
  const [sampleCountInput, setSampleCountInput] = useState<string>("1");
  const [sampleSerials, setSampleSerials] = useState<Array<{ idu: string; odu: string }>>([
    { idu: "", odu: "" },
  ]);
  const [productMake, setProductMake] = useState<string>("IFB");
  const [reservationNo, setReservationNo] = useState<string>("");
  const [reservationDate, setReservationDate] = useState<string>("");
  const [samplePosting, setSamplePosting] = useState<string>("");

  // Part Submission State
  const [partNo, setPartNo] = useState<string>("");
  const [partName, setPartName] = useState<string>("");
  const [partSamples, setPartSamples] = useState<number>(1);
  const [partSamplesInput, setPartSamplesInput] = useState<string>("1");
  const [partReserved, setPartReserved] = useState<"Yes" | "No">("No");
  const [supplierName, setSupplierName] = useState<string>("");
  const [supplierLocation, setSupplierLocation] = useState<string>("");

  // Common / Mandatory / Additional State
  const [criticality, setCriticality] = useState<string>("Medium");
  const [eventType, setEventType] = useState<string>("DV (Design)");
  const [eventOther, setEventOther] = useState<string>("");
  const [standardRef, setStandardRef] = useState<string>("IFB Standard");
  const [purpose, setPurpose] = useState<string>("");
  const [additionalDetails, setAdditionalDetails] = useState<string>("");
  const [changeDesc, setChangeDesc] = useState<string>("");
  const [specialInstruction, setSpecialInstruction] = useState<string>("");
  const [fullLoaded, setFullLoaded] = useState<"YES" | "NO">("YES");
  const [fullLoadedRemarks, setFullLoadedRemarks] = useState<string>("");

  // Selected Tests State: Map of test_id -> { selected: boolean, ikit_lengths: string[] }
  const [selectedTests, setSelectedTests] = useState<Record<number, { selected: boolean; ikit_lengths: string[] }>>({});

  // Errors State
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchMasters() {
      try {
        const labId = activeLab?.id || 1;
        const [modelsRes, testsRes, rdRes] = await Promise.all([
          fetch("/api/models"),
          fetch(`/api/tests?labId=${labId}`),
          fetch("/api/users/rd"),
        ]);

        if (modelsRes.ok) {
          const m = await modelsRes.json();
          setModels(m);
        }

        if (testsRes.ok) {
          const t = await testsRes.json();
          setTests(t);
        }

        if (rdRes.ok) {
          const rds = await rdRes.json();
          setRdApprovers(rds);
          if (rds.length === 1) {
            setRdApproverId((prev) => prev || String(rds[0].id));
          }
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
          if (user && effectiveRole !== "SUPER_ADMIN" && Number(d.requestor_id) !== Number(user.id)) {
            notify({
              type: "ERROR",
              title: "Access Denied",
              message: "Only the original requestor or Super Admin can edit this requisition.",
            });
            router.replace(`/requests/${draftId}`);
            return;
          }
          setDraftNo(d.request_no);
          if (d.state) setDraftState(d.state);
          if (d.rd_approver_id) setRdApproverId(String(d.rd_approver_id));
          if (d.is_advance_request) setIsAdvanceRequest(Number(d.is_advance_request) === 1);
          if (d.ar_notify_method === "auto" || d.ar_notify_method === "manual") setArNotifyMethod(d.ar_notify_method);
          if (d.ar_notify_days) setArNotifyDays(String(d.ar_notify_days) as "3" | "5" | "7");
          if (Array.isArray(d.attachments)) setExistingAttachments(d.attachments);
          if (d.submission_type) setSubmissionType(d.submission_type);
          if (d.model_code) setModelNo(d.model_code);
          if (d.model_name) setModelName(d.model_name);
          if (d.product_make) setProductMake(d.product_make);
          if (d.criticality) setCriticality(d.criticality);
          if (d.event_type) setEventType(d.event_type);
          if (d.event_other) setEventOther(d.event_other);
          if (d.standard_ref) setStandardRef(d.standard_ref);
          if (d.purpose) setPurpose(d.purpose);
          if (d.additional_details) setAdditionalDetails(d.additional_details);
          if (d.change_desc) setChangeDesc(d.change_desc);
          if (d.special_instruction) setSpecialInstruction(d.special_instruction);
          if (d.reservation_no) setReservationNo(d.reservation_no);
          if (d.reservation_date) setReservationDate(d.reservation_date.slice(0, 10));
          if (d.sample_posting) setSamplePosting(d.sample_posting);
          if (d.full_loaded) setFullLoaded(d.full_loaded);
          if (d.full_loaded_remarks) setFullLoadedRemarks(d.full_loaded_remarks);

          if (d.part) {
            if (d.part.part_no) setPartNo(d.part.part_no);
            if (d.part.part_name) setPartName(d.part.part_name);
            if (d.part.sample_qty) {
              const qty = Math.max(1, Number(d.part.sample_qty) || 1);
              setPartSamples(qty);
              setPartSamplesInput(String(qty));
            }
            if (d.part.is_reserved) setPartReserved(d.part.is_reserved === "Yes" ? "Yes" : "No");
            if (d.part.supplier_name) setSupplierName(d.part.supplier_name);
            if (d.part.supplier_location) setSupplierLocation(d.part.supplier_location);
          }

          if (Array.isArray(d.serials) && d.serials.length > 0) {
            const idus = d.serials.filter((s: any) => s.unit_type === "IDU").map((s: any) => s.serial_no || "");
            const odus = d.serials.filter((s: any) => s.unit_type === "ODU").map((s: any) => s.serial_no || "");
            const count = Math.max(Number(d.sample_count) || 1, idus.length, odus.length, 1);
            setSampleCount(count);
            setSampleCountInput(String(count));
            setSampleSerials(
              Array.from({ length: count }, (_, idx) => ({
                idu: idus[idx] || "",
                odu: odus[idx] || "",
              }))
            );
          } else if (d.sample_count) {
            const count = Math.max(1, Number(d.sample_count) || 1);
            setSampleCount(count);
            setSampleCountInput(String(count));
            setSampleSerials(Array.from({ length: count }, () => ({ idu: "", odu: "" })));
          }

          if (Array.isArray(d.items) && d.items.length > 0) {
            const selMap: Record<number, { selected: boolean; ikit_lengths: string[] }> = {};
            d.items.forEach((item: any) => {
              const rawLen = String(item.ikit_length || "3m");
              const normalizedLen = rawLen === "15m" || rawLen === "15.0m" ? "15m" : "3m";
              if (!selMap[item.test_id]) {
                selMap[item.test_id] = { selected: true, ikit_lengths: [normalizedLen] };
              } else if (!selMap[item.test_id].ikit_lengths.includes(normalizedLen)) {
                selMap[item.test_id].ikit_lengths.push(normalizedLen);
              }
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
          next[t.id] = {
            selected: true,
            ikit_lengths: prev[t.id]?.ikit_lengths?.length ? prev[t.id].ikit_lengths : ["3m"],
          };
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
          [testId]: { selected: true, ikit_lengths: ["3m"] },
        };
      }
    });
  };

  const handleIkitToggle = (testId: number, length: "3m" | "15m") => {
    setSelectedTests((prev) => {
      const current = prev[testId];
      const existing = current?.ikit_lengths || ["3m"];
      const hasLength = existing.includes(length);

      if (hasLength) {
        const remaining = existing.filter((l) => l !== length);
        if (remaining.length === 0) {
          // Unchecking the last remaining length deselects the test
          const copy = { ...prev };
          delete copy[testId];
          return copy;
        }
        return {
          ...prev,
          [testId]: { selected: true, ikit_lengths: remaining },
        };
      } else {
        const updated = length === "3m" ? ["3m", ...existing] : [...existing, "15m"];
        return {
          ...prev,
          [testId]: { selected: true, ikit_lengths: updated },
        };
      }
    });
  };

  const totalSelectedRuns = React.useMemo(() => {
    return Object.entries(selectedTests).reduce((sum, [tid, val]) => {
      if (!val.selected) return sum;
      const testObj = tests.find((t) => Number(t.id) === Number(tid));
      if (testObj?.ikit_applicable === 1) {
        return sum + Math.max(1, val.ikit_lengths.length);
      }
      return sum + 1;
    }, 0);
  }, [selectedTests, tests]);

  const handleSampleCountChange = (rawVal: string) => {
    if (!/^\d*$/.test(rawVal)) return;
    setSampleCountInput(rawVal);

    if (rawVal === "") return;
    const parsed = Math.max(1, parseInt(rawVal, 10));
    setSampleCount(parsed);
    setSampleSerials((prev) => {
      if (parsed === prev.length) return prev;
      if (parsed > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: parsed - prev.length }, () => ({ idu: "", odu: "" })),
        ];
      }
      return prev.slice(0, parsed);
    });
  };

  const handleSampleCountBlur = () => {
    const parsed = parseInt(sampleCountInput, 10);
    if (!sampleCountInput || isNaN(parsed) || parsed < 1) {
      setSampleCountInput("1");
      setSampleCount(1);
      setSampleSerials((prev) => (prev.length > 0 ? prev.slice(0, 1) : [{ idu: "", odu: "" }]));
    } else {
      setSampleCountInput(String(parsed));
    }
  };

  const handlePartSamplesChange = (rawVal: string) => {
    if (!/^\d*$/.test(rawVal)) return;
    setPartSamplesInput(rawVal);
    if (rawVal === "") return;
    const parsed = Math.max(1, parseInt(rawVal, 10));
    setPartSamples(parsed);
  };

  const handlePartSamplesBlur = () => {
    const parsed = parseInt(partSamplesInput, 10);
    if (!partSamplesInput || isNaN(parsed) || parsed < 1) {
      setPartSamplesInput("1");
      setPartSamples(1);
    } else {
      setPartSamplesInput(String(parsed));
    }
  };

  const handleSampleSerialChange = (index: number, unit: "idu" | "odu", value: string) => {
    setSampleSerials((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [unit]: value } : row))
    );
  };

  const handleModelNoChange = (val: string) => {
    setModelNo(val);
    const matched = models.find(
      (m) => m.model_code?.toLowerCase() === val.trim().toLowerCase()
    );
    if (matched && !modelName.trim()) {
      setModelName(matched.model_name || "");
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (submissionType === "product") {
      if (!isAdvanceRequest) {
        if (!modelNo.trim()) newErrors.modelNo = "Model No. is required";
        if (!modelName.trim()) newErrors.modelName = "Model Name is required";
        const missingSerialSample = sampleSerials.findIndex(
          (pair) => !pair.idu.trim() || !pair.odu.trim()
        );
        if (missingSerialSample !== -1) {
          newErrors.serials = `Both IDU and ODU serial numbers are required for Sample #${missingSerialSample + 1}`;
        }
        if (!reservationNo.trim()) newErrors.reservationNo = "Unit Reservation No. is required";
        if (!reservationDate) newErrors.reservationDate = "Reservation Date is required";
      }
    } else {
      if (!isAdvanceRequest) {
        if (!partNo.trim()) newErrors.partNo = "Part number is required";
        if (!partName.trim()) newErrors.partName = "Part name is required";
      }
    }
    if (!rdApproverId) newErrors.rdApproverId = "Please select an R&D Approver";
    if (!purpose.trim()) newErrors.purpose = "Requisition purpose is required";
    if (eventType === "Others" && !eventOther.trim()) {
      newErrors.eventOther = "Please specify the test event";
    }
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
      const serials: Array<{ unit_type: "IDU" | "ODU"; serial_no: string }> = [];
      if (submissionType === "product") {
        sampleSerials.forEach((pair) => {
          if (pair.idu.trim()) serials.push({ unit_type: "IDU", serial_no: pair.idu.trim() });
          if (pair.odu.trim()) serials.push({ unit_type: "ODU", serial_no: pair.odu.trim() });
        });
      }

      const partPayload =
        submissionType === "part"
          ? {
              part_no: partNo.trim(),
              part_name: partName.trim(),
              sample_qty: partSamples,
              is_reserved: partReserved,
              supplier_name: supplierName.trim() || null,
              supplier_location: supplierLocation.trim() || null,
            }
          : null;

      const testItems = Object.entries(selectedTests).flatMap(([tid, val]) => {
        const testObj = tests.find((t) => Number(t.id) === Number(tid));
        if (testObj?.ikit_applicable === 1) {
          const lengths = val.ikit_lengths.length > 0 ? val.ikit_lengths : ["3m"];
          return lengths.map((len) => ({
            test_id: Number(tid),
            ikit_length: len,
          }));
        }
        return [{ test_id: Number(tid), ikit_length: "3m" }];
      });

      const uploadPendingFiles = async (targetRequestId: number) => {
        if (pendingFiles.length === 0) return;
        const fd = new FormData();
        pendingFiles.forEach((f) => fd.append("files", f));
        const upRes = await fetch(`/api/requests/${targetRequestId}/attachments`, {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) {
          const errJson = await upRes.json().catch(() => ({}));
          throw new Error(errJson.error || "Failed to upload attachments");
        }
      };

      if (draftId) {
        const payload = {
          action: isDraft ? "update_draft" : "submit_draft",
          userId: user?.id || 1,
          criticality,
          is_advance_request: isAdvanceRequest,
          ar_notify_method: isAdvanceRequest ? arNotifyMethod : null,
          ar_notify_days: isAdvanceRequest && arNotifyMethod === "auto" ? Number(arNotifyDays) : null,
          need_by_date: null,
          submission_type: submissionType,
          model_no: submissionType === "product" ? modelNo.trim() : null,
          model_name: submissionType === "product" ? modelName.trim() : null,
          rd_approver_id: rdApproverId ? Number(rdApproverId) : null,
          sample_count: submissionType === "product" ? sampleCount : partSamples,
          product_make: productMake.trim() || "IFB",
          reservation_no: reservationNo.trim() || null,
          reservation_date: reservationDate || null,
          sample_posting: samplePosting.trim() || null,
          event_type: eventType,
          event_other: eventType === "Others" ? eventOther.trim() || null : null,
          standard_ref: standardRef.trim() || "IFB Standard",
          change_desc: changeDesc.trim() || null,
          special_instruction: specialInstruction.trim() || null,
          purpose: purpose.trim(),
          additional_details: additionalDetails.trim() || null,
          full_loaded: fullLoaded,
          full_loaded_remarks: fullLoadedRemarks.trim() || null,
          serials,
          part: partPayload,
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

        await uploadPendingFiles(Number(draftId));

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
          is_advance_request: isAdvanceRequest,
          ar_notify_method: isAdvanceRequest ? arNotifyMethod : null,
          ar_notify_days: isAdvanceRequest && arNotifyMethod === "auto" ? Number(arNotifyDays) : null,
          need_by_date: null,
          submission_type: submissionType,
          model_no: submissionType === "product" ? modelNo.trim() : null,
          model_name: submissionType === "product" ? modelName.trim() : null,
          rd_approver_id: rdApproverId ? Number(rdApproverId) : null,
          sample_count: submissionType === "product" ? sampleCount : partSamples,
          product_make: productMake.trim() || "IFB",
          reservation_no: reservationNo.trim() || null,
          reservation_date: reservationDate || null,
          sample_posting: samplePosting.trim() || null,
          event_type: eventType,
          event_other: eventType === "Others" ? eventOther.trim() || null : null,
          standard_ref: standardRef.trim() || "IFB Standard",
          change_desc: changeDesc.trim() || null,
          special_instruction: specialInstruction.trim() || null,
          purpose: purpose.trim(),
          additional_details: additionalDetails.trim() || null,
          full_loaded: fullLoaded,
          full_loaded_remarks: fullLoadedRemarks.trim() || null,
          is_draft: isDraft,
          serials,
          part: partPayload,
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

        if (createdId) {
          await uploadPendingFiles(Number(createdId));
        }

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
          {/* Card 1: Requisition Overview & Product / Part Identification */}
          <Card className="border shadow-2xs">
            <CardHeader className="p-4 border-b bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold">1. Requisition & Sample Identification</CardTitle>
                <CardDescription className="text-xs">
                  Choose submission type and enter model/part details and sample serial numbers
                </CardDescription>
              </div>
              <div className="inline-flex rounded-lg border bg-background p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSubmissionType("product")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    submissionType === "product"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Product (Model)
                </button>
                <button
                  type="button"
                  onClick={() => setSubmissionType("part")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    submissionType === "part"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Part
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-5">
              {/* Advance Request Toggle & Notification Method */}
              <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={isAdvanceRequest}
                    onCheckedChange={(checked) => setIsAdvanceRequest(Boolean(checked))}
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5 text-xs">
                    <span className="font-semibold text-foreground">Advance Request</span>
                    <p className="text-[11px] text-muted-foreground">
                      Book lab capacity in advance. Model details, machine serial numbers, and reservation details are optional now. Only QA HOD and R&amp;D Engineer approvals are needed before scheduling; Logistics Approval will be added once you enter machine details later.
                    </p>
                  </div>
                </label>

                {isAdvanceRequest && (
                  <div className="pl-6 pt-2 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1.5">
                      <label className="font-medium text-foreground">
                        Machine Details Reminder Method
                      </label>
                      <Select
                        value={arNotifyMethod}
                        onValueChange={(v) => setArNotifyMethod((v as "manual" | "auto") || "manual")}
                      >
                        <SelectTrigger className="h-9 w-full text-xs bg-background">
                          <SelectValue>
                            {(val) =>
                              val === "auto"
                                ? "Auto Email (before scheduled test)"
                                : "Manual (Lab Incharge notifies)"
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="w-auto min-w-[var(--anchor-width)]">
                          <SelectItem value="manual" className="text-xs">
                            Manual (Lab Incharge notifies when logged in)
                          </SelectItem>
                          <SelectItem value="auto" className="text-xs">
                            Auto Email Notification before scheduled test
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {arNotifyMethod === "auto" && (
                      <div className="space-y-1.5">
                        <label className="font-medium text-foreground">
                          Send Auto Reminder Before Test Date
                        </label>
                        <Select
                          value={arNotifyDays}
                          onValueChange={(v) => setArNotifyDays((v as "3" | "5" | "7") || "3")}
                        >
                          <SelectTrigger className="h-9 w-full text-xs bg-background">
                            <SelectValue>
                              {(val) => `${val || "3"} days before scheduled test`}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="w-auto min-w-[var(--anchor-width)]">
                            <SelectItem value="3" className="text-xs">3 days before scheduled test</SelectItem>
                            <SelectItem value="5" className="text-xs">5 days before scheduled test</SelectItem>
                            <SelectItem value="7" className="text-xs">7 days before scheduled test</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Top Row: Criticality & R&D Approver */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                <FormField label="R&D Approver" required error={errors.rdApproverId}>
                  <Select value={rdApproverId} onValueChange={(v) => setRdApproverId(v || "")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select R&D Approver...">
                        {(val) => {
                          if (!val) return "Select R&D Approver...";
                          const u = rdApprovers.find((r) => String(r.id) === String(val));
                          return u ? `${u.full_name} (${u.employee_code})` : val;
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {rdApprovers.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)} className="text-xs">
                          {u.full_name} ({u.employee_code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              {submissionType === "product" ? (
                <div className="space-y-4 pt-2 border-t">
                  <div className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    A. Model Details (Product Submission)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Model No." required error={errors.modelNo}>
                      <Input
                        list="model-code-suggestions"
                        placeholder="e.g. CI183GD22RGM3"
                        value={modelNo}
                        onChange={(e) => handleModelNoChange(e.target.value)}
                        className="h-9 text-xs font-mono"
                      />
                      <datalist id="model-code-suggestions">
                        {models.map((m) => (
                          <option key={m.id} value={m.model_code}>
                            {m.model_name}
                          </option>
                        ))}
                      </datalist>
                    </FormField>

                    <FormField label="Model Name" required error={errors.modelName}>
                      <Input
                        placeholder="e.g. 1.5 T 3★ Inverter Split"
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Sample Count" description="Sets of IDU + ODU">
                      <Input
                        type="number"
                        min={1}
                        value={sampleCountInput}
                        onChange={(e) => handleSampleCountChange(e.target.value)}
                        onBlur={handleSampleCountBlur}
                        className="h-9 text-xs font-mono"
                      />
                    </FormField>
                  </div>

                  {/* Dynamic Paired IDU / ODU Serial Numbers */}
                  <div className={`space-y-2.5 rounded-lg border p-3 ${errors.serials ? "border-destructive bg-destructive/5" : "bg-muted/20"}`}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-foreground">
                        Sample Serial Numbers <span className="text-destructive">*</span> ({sampleCount} {sampleCount === 1 ? "set" : "sets"} · {sampleCount * 2} units total)
                      </span>
                      <span className="text-muted-foreground">Both IDU & ODU serials required per sample</span>
                    </div>
                    {errors.serials && (
                      <div className="text-[11px] font-medium text-destructive">
                        {errors.serials}
                      </div>
                    )}
                    <div className="space-y-2">
                      {sampleSerials.map((pair, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                          <div className="sm:col-span-2 text-[11px] font-semibold text-muted-foreground font-mono">
                            Sample #{idx + 1}
                          </div>
                          <div className="sm:col-span-5">
                            <Input
                              placeholder={`IDU Serial #${idx + 1} * (e.g. IN2401829)`}
                              value={pair.idu}
                              onChange={(e) => handleSampleSerialChange(idx, "idu", e.target.value)}
                              className="h-8 text-xs font-mono bg-background"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <Input
                              placeholder={`ODU Serial #${idx + 1} * (e.g. OU5104921)`}
                              value={pair.odu}
                              onChange={(e) => handleSampleSerialChange(idx, "odu", e.target.value)}
                              className="h-8 text-xs font-mono bg-background"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Product Make">
                      <Input
                        placeholder="e.g. IFB"
                        value={productMake}
                        onChange={(e) => setProductMake(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Unit Reservation No." required error={errors.reservationNo} description="Store reservation voucher">
                      <Input
                        placeholder="e.g. UR-7492"
                        value={reservationNo}
                        onChange={(e) => setReservationNo(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Reservation Date" required error={errors.reservationDate}>
                      <Input
                        type="date"
                        value={reservationDate}
                        onChange={(e) => setReservationDate(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Posting Details" description="Warehouse / store posting reference">
                      <Input
                        placeholder="e.g. Stores Bay 3 / SAP Doc No."
                        value={samplePosting}
                        onChange={(e) => setSamplePosting(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pt-2 border-t">
                  <div className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    B. Part Details (Part Submission)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Part No." required error={errors.partNo}>
                      <Input
                        placeholder="e.g. PT-44210"
                        value={partNo}
                        onChange={(e) => setPartNo(e.target.value)}
                        className="h-9 text-xs font-mono"
                      />
                    </FormField>

                    <FormField label="Part Name" required error={errors.partName}>
                      <Input
                        placeholder="e.g. BLDC Fan Motor"
                        value={partName}
                        onChange={(e) => setPartName(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Sample Count (No. of Samples)">
                      <Input
                        type="number"
                        min={1}
                        value={partSamplesInput}
                        onChange={(e) => handlePartSamplesChange(e.target.value)}
                        onBlur={handlePartSamplesBlur}
                        className="h-9 text-xs font-mono"
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Part Reservation Done">
                      <Select value={partReserved} onValueChange={(v) => setPartReserved((v as "Yes" | "No") || "No")}>
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Yes" className="text-xs">Yes</SelectItem>
                          <SelectItem value="No" className="text-xs">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>

                    <FormField label="Supplier Name">
                      <Input
                        placeholder="e.g. Nidec / Panasonic"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>

                    <FormField label="Supplier Mfg Location">
                      <Input
                        placeholder="e.g. Pune / Thailand"
                        value={supplierLocation}
                        onChange={(e) => setSupplierLocation(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {/* C. Requestor Details (Auto-filled) */}
              <div className="pt-3 border-t">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  C. Requestor Details (Auto-filled)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border bg-muted/20 p-3 text-xs">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Name</div>
                    <div className="font-semibold text-foreground truncate">{user?.full_name || "—"}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Department</div>
                    <div className="font-medium text-foreground truncate">{user?.department || "—"}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Email</div>
                    <div className="font-medium text-foreground truncate" title={user?.email}>{user?.email || "—"}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Phone</div>
                    <div className="font-medium text-foreground font-mono truncate">{user?.phone || "—"}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Engineering Context, Mandatory & Additional Details */}
          <Card className="border shadow-2xs">
            <CardHeader className="p-4 border-b bg-muted/20">
              <CardTitle className="text-sm font-semibold">2. Mandatory & Additional Details</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Test Event" required>
                  <Select value={eventType} onValueChange={(v) => setEventType(v || "DV (Design)")}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select Event...">
                        {(val) => {
                          const map: Record<string, string> = {
                            "DV (Design)": "DV (Design Validation)",
                            "PV / PP (Pilot)": "PV / PP (Pilot)",
                            "Mass Production": "Mass Production",
                            "Field Issue": "Field Issue",
                            "Design Change (ECN)": "Design Change (ECN)",
                            "Alternate Supplier": "Alternate Supplier",
                            CI: "CI (Continuous Improvement)",
                            Routine: "Routine Audit",
                            Others: "Others",
                          };
                          return map[val] || val;
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DV (Design)" className="text-xs">DV (Design Validation)</SelectItem>
                      <SelectItem value="PV / PP (Pilot)" className="text-xs">PV / PP (Pilot)</SelectItem>
                      <SelectItem value="Mass Production" className="text-xs">Mass Production</SelectItem>
                      <SelectItem value="Field Issue" className="text-xs">Field Issue</SelectItem>
                      <SelectItem value="Design Change (ECN)" className="text-xs">Design Change (ECN)</SelectItem>
                      <SelectItem value="Alternate Supplier" className="text-xs">Alternate Supplier</SelectItem>
                      <SelectItem value="CI" className="text-xs">CI (Continuous Improvement)</SelectItem>
                      <SelectItem value="Routine" className="text-xs">Routine Audit</SelectItem>
                      <SelectItem value="Others" className="text-xs">Others</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Test Standard">
                  <Input
                    placeholder="e.g. IFB Standard / IS 1391"
                    value={standardRef}
                    onChange={(e) => setStandardRef(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>
              </div>

              {eventType === "Others" && (
                <FormField label="Specify Other Event" required error={errors.eventOther}>
                  <Input
                    placeholder="Please specify the test event..."
                    value={eventOther}
                    onChange={(e) => setEventOther(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>
              )}

              <FormField label="Test Purpose" required error={errors.purpose}>
                <Input
                  placeholder="e.g. Design validation of new 1.5 T platform with ECN-118 condenser"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="h-9 text-xs"
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Changes / Modification Done (if any)" description="Details of modified components or software">
                  <Textarea
                    placeholder="Describe ECN modifications, new supplier parts, or structural changes..."
                    value={changeDesc}
                    onChange={(e) => setChangeDesc(e.target.value)}
                    className="text-xs min-h-[70px]"
                  />
                </FormField>

                <FormField label="Special Request" description="Special chamber conditions or handling instructions">
                  <Textarea
                    placeholder="Any special test setup, voltage, or instrumentation instructions..."
                    value={specialInstruction}
                    onChange={(e) => setSpecialInstruction(e.target.value)}
                    className="text-xs min-h-[70px]"
                  />
                </FormField>
              </div>

              <FormField label="Additional Details" description="Any extra context for DQA / Logistics">
                <Textarea
                  placeholder="Additional notes or reference documents..."
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value)}
                  className="text-xs min-h-[60px]"
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t">
                <FormField label="Full Loaded Model Submitted for DV">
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

                <FormField label="Full Loaded Remarks" className="sm:col-span-2">
                  <Input
                    placeholder="Remarks if any (e.g. missing remote, pilot PCB)..."
                    value={fullLoadedRemarks}
                    onChange={(e) => setFullLoadedRemarks(e.target.value)}
                    className="h-9 text-xs"
                  />
                </FormField>
              </div>

              {/* File Attachments (PDF, Word, Excel, PPT, Images) */}
              <div className="space-y-2.5 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-primary" />
                    <span>Attachments (PDF, Word, Excel, PPT, Images)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-background hover:bg-muted text-xs font-medium cursor-pointer transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Add Files</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                          setPendingFiles((prev) => [...prev, ...files]);
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {(existingAttachments.length > 0 || pendingFiles.length > 0) && (
                  <div className="space-y-1.5">
                    {existingAttachments.map((att) => (
                      <div
                        key={`existing-${att.id}`}
                        className="flex items-center justify-between gap-2 rounded-md border bg-muted/20 px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate font-medium text-foreground">{att.original_name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            if (!draftId) return;
                            await fetch(`/api/requests/${draftId}/attachments/${att.id}`, {
                              method: "DELETE",
                            });
                            setExistingAttachments((prev) => prev.filter((a) => a.id !== att.id));
                          }}
                          className="h-6 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    {pendingFiles.map((file, idx) => (
                      <div
                        key={`pending-${idx}-${file.name}`}
                        className="flex items-center justify-between gap-2 rounded-md border border-dashed border-primary/40 bg-primary/5 px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate font-medium text-foreground">
                          {file.name} <span className="text-[10px] text-muted-foreground">(ready to upload)</span>
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                          className="h-6 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                  {totalSelectedRuns} test run(s) selected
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

                              {/* Multi-select I-Kit Selection (3m & 15m) if applicable */}
                              {isSelected && t.ikit_applicable === 1 && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[10px] text-muted-foreground font-medium">I-Kit:</span>
                                  {(["3m", "15m"] as const).map((len) => {
                                    const checked = (selectedTests[t.id]?.ikit_lengths || []).includes(len);
                                    return (
                                      <label
                                        key={len}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono font-semibold cursor-pointer select-none transition-colors ${
                                          checked
                                            ? "bg-primary/10 border-primary text-primary"
                                            : "bg-background border-border text-muted-foreground hover:text-foreground"
                                        }`}
                                      >
                                        <Checkbox
                                          checked={checked}
                                          onCheckedChange={() => handleIkitToggle(t.id, len)}
                                          className="size-3.5"
                                        />
                                        <span>{len}</span>
                                      </label>
                                    );
                                  })}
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
                  <span className="text-muted-foreground">Submission Type:</span>
                  <span className="font-semibold text-foreground capitalize">{submissionType}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">{submissionType === "product" ? "Product Model:" : "Part:"}</span>
                  <span
                    className="font-semibold text-foreground truncate max-w-[140px] text-right"
                    title={
                      submissionType === "product"
                        ? modelName || modelNo
                        : partName || partNo
                    }
                  >
                    {submissionType === "product"
                      ? modelName || modelNo || "—"
                      : partName || partNo || "—"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Sample Count:</span>
                  <span className="font-semibold text-foreground font-mono">
                    {submissionType === "product" ? `${sampleCount} (${sampleCount * 2} units)` : partSamples}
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
                  <span className="text-muted-foreground">Selected Test Runs:</span>
                  <span className="font-bold text-primary">{totalSelectedRuns}</span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <Button
                  onClick={() => handleSubmit(false)}
                  disabled={loading || draftLoading}
                  className="w-full gap-2 text-xs shadow-xs"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>{draftId && draftState === "RETURNED" ? "Resubmit Requisition" : "Submit Requisition"}</span>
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
