"use client";

import React from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PackageCheck, Camera, Plus, CheckCircle2 } from "lucide-react";

export default function ShippingPage() {
  const { activeLab } = useAuth();

  const photoSlots = [
    { code: "carton", name: "Carton – front/label", mandatory: true },
    { code: "oduPack", name: "ODU packed with pipe coil", mandatory: true },
    { code: "oduFront", name: "ODU front view", mandatory: true },
    { code: "legL", name: "Basepan leg – left", mandatory: true },
    { code: "legR", name: "Basepan leg – right", mandatory: true },
    { code: "mp1", name: "Basepan mounting point – 1", mandatory: true },
    { code: "mp2", name: "Basepan mounting point – 2", mandatory: true },
    { code: "mp3", name: "Basepan mounting point – 3", mandatory: true },
    { code: "other", name: "Other / additional inspection", mandatory: false },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipping & Transit Durability Reports"
        description={`Packaging drop tests, mechanical vibration simulation, and basepan structural inspections for ${activeLab?.lab_name || "DQA Lab"}`}
        breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Shipping Reports" }]}
        actions={
          <Button size="sm" className="gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Create Shipping Report</span>
          </Button>
        }
      />

      <Card className="border shadow-2xs">
        <CardHeader className="p-4 border-b bg-muted/20">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-primary" />
            <span>Standard Photographic Evidence Matrix (9 Photo Slots)</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Prescribed photographic documentation required before declaring transit compliance
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {photoSlots.map((slot) => (
              <div
                key={slot.code}
                className="p-3 rounded-lg border border-dashed flex flex-col justify-between gap-3 bg-muted/10 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="font-semibold text-xs text-foreground">{slot.name}</span>
                    <p className="font-mono text-[10px] text-muted-foreground">{slot.code}</p>
                  </div>
                  {slot.mandatory ? (
                    <Badge variant="outline" className="text-[10px] text-rose-600 dark:text-rose-400 border-rose-300">
                      Required
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[10px]">
                      Optional
                    </Badge>
                  )}
                </div>

                <div className="flex items-center justify-center p-6 rounded bg-card/60 border border-muted text-muted-foreground">
                  <Camera className="h-6 w-6 opacity-40" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
