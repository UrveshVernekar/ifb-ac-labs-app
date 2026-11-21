"use client";

import React, { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle, Scan, ShieldCheck, Plus } from "lucide-react";

export default function InspectionPage() {
  const { activeLab, user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Initial Physical & Electrical Inspection"
        description={`Standard 22-checkpoint verification for engineering samples arriving at ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Initial Inspection" }]}
        actions={
          <Button size="sm" className="gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>New Inspection Audit</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* IDU Verification Section */}
        <Card className="border shadow-2xs">
          <CardHeader className="p-4 border-b bg-muted/20">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Indoor Unit (IDU) Audit Checklist (11 Checkpoints)</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Fitment, aesthetic, EPS packing, PCB switch, evaporator coil & rating labels
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3 text-xs">
            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>1. Model Name & Sr. No Verification</span>
                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">Auto Scan</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Checks scanned barcode matches production registry and requisition voucher.</p>
            </div>

            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>2. Aesthetic Inspection (Carton, Labels, Accessories)</span>
                <Badge variant="secondary" className="text-[10px]">Visual Check</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Inspect carton condition, warning stickers, BEE label, remote & user manual.</p>
            </div>

            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>3. Evaporator Coil & Sensor Fitment</span>
                <Badge variant="secondary" className="text-[10px]">Photo Required</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Check fin condition, copper tube bending, thermal sensor tight clip fitment.</p>
            </div>
          </CardContent>
        </Card>

        {/* ODU Verification Section */}
        <Card className="border shadow-2xs">
          <CardHeader className="p-4 border-b bg-muted/20">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Outdoor Unit (ODU) Audit Checklist (11 Checkpoints)</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Condenser coil, compressor jacket, motor part numbers & basepan legs
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3 text-xs">
            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>1. Model Name & Sr. No Verification</span>
                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">Auto Scan</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Outdoor unit barcode and compressor serial tag scan.</p>
            </div>

            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>2. Condenser Coil Condition & Fin Alignment</span>
                <Badge variant="secondary" className="text-[10px]">Visual Check</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Inspect microchannel/fin alignment, scratch inspection, dent verification.</p>
            </div>

            <div className="p-3 rounded-lg border bg-muted/10 space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>3. Compressor Jacket & Sensor Fitment</span>
                <Badge variant="secondary" className="text-[10px]">Photo Required</Badge>
              </div>
              <p className="text-muted-foreground text-[11px]">Compressor sound blanket wrapping and discharge sensor placement check.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
