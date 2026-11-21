"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/common/layout/page-header";
import { SectionHeader } from "@/components/common/layout/section-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { PermissionGuard } from "@/components/rbac/permission-guard";
import { ColumnConfig } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Shield, Users, Layers, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminPage() {
  const { user, effectiveRole } = useAuth();
  const [labs, setLabs] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAdminData() {
      setLoading(true);
      try {
        const [labsRes, facRes] = await Promise.all([
          fetch("/api/labs"),
          fetch("/api/facilities?labId=1"),
        ]);
        if (labsRes.ok) setLabs(await labsRes.json());
        if (facRes.ok) setFacilities(await facRes.json());
      } catch (err) {
        console.error("Admin fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchAdminData();
  }, []);

  const labColumns: ColumnConfig<any>[] = [
    {
      key: "lab_code",
      header: "Lab Code",
      sortable: true,
      render: (row) => <Badge variant="outline" className="font-mono font-bold">{row.lab_code}</Badge>,
    },
    {
      key: "lab_name",
      header: "Laboratory Name",
      sortable: true,
      render: (row) => <span className="font-semibold text-foreground">{row.lab_name}</span>,
    },
    {
      key: "division",
      header: "Division / BU",
      sortable: true,
      render: (row) => row.division,
    },
    {
      key: "location",
      header: "Facility Campus",
      sortable: true,
      render: (row) => row.location,
    },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <Badge variant={row.active === 1 ? "default" : "destructive"} className="text-[10px]">
          {row.active === 1 ? "Active" : "Disabled"}
        </Badge>
      ),
    },
  ];

  const facilityColumns: ColumnConfig<any>[] = [
    {
      key: "facility_code",
      header: "Station Code",
      sortable: true,
      render: (row) => <Badge variant="outline" className="font-mono font-semibold">{row.facility_code}</Badge>,
    },
    {
      key: "facility_name",
      header: "Facility / Chamber Name",
      sortable: true,
      render: (row) => <span className="font-medium text-foreground">{row.facility_name}</span>,
    },
    {
      key: "facility_type",
      header: "Apparatus Type",
      sortable: true,
      render: (row) => row.facility_type,
    },
    {
      key: "location_line",
      header: "Line / Bay",
      render: (row) => row.location_line || "—",
    },
    {
      key: "is_operational",
      header: "Operational State",
      render: (row) => (
        <Badge variant={row.is_operational === 1 ? "default" : "secondary"} className="text-[10px]">
          {row.is_operational === 1 ? "Operational" : "Maintenance"}
        </Badge>
      ),
    },
  ];

  return (
    <PermissionGuard
      requiredRoles={["SUPER_ADMIN", "INC"]}
      fallback={
        <div className="p-12 text-center text-muted-foreground border rounded-lg bg-card/40">
          <Shield className="h-10 w-10 text-destructive mx-auto mb-3 opacity-80" />
          <h3 className="text-base font-bold text-foreground">Access Restricted</h3>
          <p className="text-xs text-muted-foreground mt-1">
            This module is restricted to Super Administrators and Laboratory Incharges.
          </p>
        </div>
      }
    >
      <div className="space-y-6">
        <PageHeader
          title="Multi-Lab Administration & System Governance"
          description="Centralized laboratory onboarding, facility configuration, and RBAC governance"
          breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Admin & Control" }]}
        />

        {/* Registered Laboratories Section */}
        <div className="space-y-3">
          <SectionHeader
            title="Registered Enterprise Laboratories"
            description="Central master list of independent laboratory facilities running on lab_db"
            actions={
              <Button size="sm" variant="outline" className="text-xs gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Register New Lab</span>
              </Button>
            }
          />

          <DataTable
            data={labs}
            columns={labColumns}
            pageSizeOptions={[5, 10, 25]}
            defaultPageSize={5}
            enableExport={true}
            exportFileName="Enterprise_Laboratories"
            searchPlaceholder="Search laboratories..."
            isLoading={loading}
          />
        </div>

        {/* Testing Facilities Section */}
        <div className="space-y-3">
          <SectionHeader
            title="Chambers & Testing Apparatus"
            description="Registered testing chambers, calorimeters, and psychrometric stations"
            actions={
              <Button size="sm" variant="outline" className="text-xs gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Chamber / Rig</span>
              </Button>
            }
          />

          <DataTable
            data={facilities}
            columns={facilityColumns}
            pageSizeOptions={[5, 10, 25]}
            defaultPageSize={5}
            enableExport={true}
            exportFileName="Chambers_Facilities"
            searchPlaceholder="Search facilities..."
            isLoading={loading}
          />
        </div>
      </div>
    </PermissionGuard>
  );
}
