"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNotification } from "@/hooks/use-notification";
import { PageHeader } from "@/components/common/layout/page-header";
import { SectionHeader } from "@/components/common/layout/section-header";
import { DataTable } from "@/components/common/data-table/data-table";
import { PermissionGuard } from "@/components/rbac/permission-guard";
import { ColumnConfig } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Building2,
  Shield,
  Users,
  Layers,
  Plus,
  KeyRound,
  Edit,
  UserCheck,
  UserX,
  UserPlus,
  Lock,
  Clock,
} from "lucide-react";
import { AddEditUserDialog } from "@/components/admin/add-edit-user-dialog";
import { ResetPasswordDialog } from "@/components/admin/reset-password-dialog";
import { EditTestTimeDialog } from "@/components/admin/edit-test-time-dialog";

const ROLE_BADGE_STYLE: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-300 dark:border-red-800",
  HOD: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  INC: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800",
  RD: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300 dark:border-blue-800",
  TECH: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300 dark:border-purple-800",
  OPR: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  LOG: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
  REQ: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
};

export default function AdminPage() {
  const { user, effectiveRole } = useAuth();
  const { notify } = useNotification();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [labs, setLabs] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [testMaster, setTestMaster] = useState<any[]>([]);
  const [testCategoryFilter, setTestCategoryFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<any | null>(null);
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [selectedUserForPwd, setSelectedUserForPwd] = useState<any | null>(null);
  const [isResetPwdOpen, setIsResetPwdOpen] = useState(false);
  const [selectedTestForEdit, setSelectedTestForEdit] = useState<any | null>(null);
  const [isEditTestOpen, setIsEditTestOpen] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) setUsers(await res.json());
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  const fetchTestMaster = async () => {
    try {
      const res = await fetch("/api/tests?labId=1");
      if (res.ok) setTestMaster(await res.json());
    } catch (err) {
      console.error("Failed to fetch test master:", err);
    }
  };

  const handleToggleIkit = async (row: any) => {
    const nextVal = Number(row.ikit_applicable) === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/tests/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ikit_applicable: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update I-Kit setting");
      notify(
        "SUCCESS",
        "I-Kit Setting Updated",
        `${row.test_code} I-Kit selection is now ${nextVal === 1 ? "Valid (3m / 15m)" : "Not Applicable"}.`
      );
      fetchTestMaster();
    } catch (err: any) {
      notify("ERROR", "Update Failed", err.message || "Failed to update I-Kit setting");
    }
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes, labsRes, facRes, testsRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/roles"),
        fetch("/api/labs"),
        fetch("/api/facilities?labId=1"),
        fetch("/api/tests?labId=1"),
      ]);
      if (usersRes.ok) setUsers(await usersRes.json());
      if (rolesRes.ok) setRoles(await rolesRes.json());
      if (labsRes.ok) setLabs(await labsRes.json());
      if (facRes.ok) setFacilities(await facRes.json());
      if (testsRes.ok) setTestMaster(await testsRes.json());
    } catch (err) {
      console.error("Admin fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleUserActive = async (targetUser: any) => {
    if (targetUser.role_code === "SUPER_ADMIN" && effectiveRole !== "SUPER_ADMIN") {
      notify("WARNING", "Action Prohibited", "Super Admin accounts cannot be modified or deactivated by lower roles.");
      return;
    }
    if (targetUser.id === user?.id) {
      notify("WARNING", "Action Prohibited", "You cannot deactivate your own logged-in account.");
      return;
    }
    try {
      const newActive = targetUser.active === 1 ? 0 : 1;
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_active",
          active: newActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update account status");

      notify(
        newActive === 1 ? "SUCCESS" : "WARNING",
        "Account Status Updated",
        `Account for ${targetUser.full_name} is now ${newActive === 1 ? "Active" : "Disabled"}.`
      );
      await fetchUsers();
    } catch (err: any) {
      notify("ERROR", "Status Update Failed", err.message);
    }
  };

  // User Table Columns
  const userColumns: ColumnConfig<any>[] = [
    {
      key: "employee_code",
      header: "Emp Code",
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-bold text-foreground">
          {row.employee_code}
        </span>
      ),
    },
    {
      key: "full_name",
      header: "User Identity",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-foreground text-xs">{row.full_name}</div>
          <div className="text-[11px] text-muted-foreground">{row.email}</div>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      sortable: true,
      render: (row) => (
        <span className="text-xs text-muted-foreground">{row.department || "—"}</span>
      ),
    },
    {
      key: "role_name",
      header: "Assigned Role",
      sortable: true,
      render: (row) => (
        <Badge
          variant="outline"
          className={`text-[10px] font-semibold border ${
            ROLE_BADGE_STYLE[row.role_code] || "bg-muted text-muted-foreground"
          }`}
        >
          {row.role_name || row.role_code || "Unassigned"}
        </Badge>
      ),
    },
    {
      key: "lab_code",
      header: "Assigned Lab",
      sortable: true,
      render: (row) => (
        <span className="text-xs font-mono font-medium text-foreground">
          {row.lab_code || "Global"}
        </span>
      ),
    },
    {
      key: "active",
      header: "Status",
      sortable: true,
      render: (row) => (
        <Badge
          variant={row.active === 1 ? "default" : "destructive"}
          className="text-[10px] font-medium"
        >
          {row.active === 1 ? "Active" : "Disabled"}
        </Badge>
      ),
    },
    {
      key: "last_login_at",
      header: "Last Sign-In",
      sortable: true,
      render: (row) => (
        <span className="text-[11px] text-muted-foreground">
          {row.last_login_at
            ? new Date(row.last_login_at).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "Never"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => {
        const isTargetSuperAdmin = row.role_code === "SUPER_ADMIN";
        const isLocked = isTargetSuperAdmin && effectiveRole !== "SUPER_ADMIN";

        if (isLocked) {
          return (
            <div className="flex items-center justify-end">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-muted/60 text-muted-foreground border border-border select-none shadow-xs"
                title="Super Admin account is protected and cannot be edited by lower roles."
              >
                <Lock className="h-3 w-3 text-red-500/80" />
                <span>Protected</span>
              </span>
            </div>
          );
        }

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
              onClick={() => {
                setSelectedUserForEdit(row);
                setIsAddEditOpen(true);
              }}
              title="Edit User Details"
            >
              <Edit className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 gap-1 cursor-pointer"
              onClick={() => {
                setSelectedUserForPwd(row);
                setIsResetPwdOpen(true);
              }}
              title="Reset Password"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Password</span>
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className={`h-7 px-2 text-xs gap-1 cursor-pointer ${
                row.active === 1
                  ? "text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              }`}
              onClick={() => handleToggleUserActive(row)}
              disabled={row.id === user?.id}
              title={
                row.id === user?.id
                  ? "Cannot deactivate your own account"
                  : row.active === 1
                  ? "Deactivate User"
                  : "Activate User"
              }
            >
              {row.active === 1 ? (
                <>
                  <UserX className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Disable</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Enable</span>
                </>
              )}
            </Button>
          </div>
        );
      },
    },
  ];

  // Lab Master Columns
  const labColumns: ColumnConfig<any>[] = [
    {
      key: "lab_code",
      header: "Lab Code",
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className="font-mono font-bold">
          {row.lab_code}
        </Badge>
      ),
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

  // Facility Columns
  const facilityColumns: ColumnConfig<any>[] = [
    {
      key: "facility_code",
      header: "Station Code",
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className="font-mono font-semibold">
          {row.facility_code}
        </Badge>
      ),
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
        <Badge
          variant={row.is_operational === 1 ? "default" : "secondary"}
          className="text-[10px]"
        >
          {row.is_operational === 1 ? "Operational" : "Maintenance"}
        </Badge>
      ),
    },
  ];

  const testMasterColumns: ColumnConfig<any>[] = [
    {
      key: "test_code",
      header: "Code",
      sortable: true,
      render: (row) => <span className="font-mono text-xs font-bold text-primary">{row.test_code}</span>,
    },
    {
      key: "test_name",
      header: "Test Name",
      sortable: true,
      render: (row) => (
        <div className="font-semibold text-xs text-foreground">{row.test_name}</div>
      ),
    },
    {
      key: "category_name",
      header: "Test Category",
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className="text-[10px] font-medium">
          {row.category_name || "Uncategorized"}
        </Badge>
      ),
    },
    {
      key: "run_minutes",
      header: "Standard Time",
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-foreground">
          {row.run_minutes} min
        </span>
      ),
    },
    {
      key: "install_minutes",
      header: "Install",
      sortable: true,
      render: (row) => <span className="font-mono text-xs text-muted-foreground">{row.install_minutes ?? 0} min</span>,
    },
    {
      key: "condition_minutes",
      header: "Conditioning",
      sortable: true,
      render: (row) => <span className="font-mono text-xs text-muted-foreground">{row.condition_minutes ?? 0} min</span>,
    },
    {
      key: "buffer_minutes",
      header: "Buffer",
      sortable: true,
      render: (row) => <span className="font-mono text-xs text-muted-foreground">{row.buffer_minutes ?? 0} min</span>,
    },
    {
      key: "ikit_applicable",
      header: "I-Kit Selection",
      sortable: true,
      render: (row) => {
        const isValid = Number(row.ikit_applicable) === 1;
        return (
          <button
            type="button"
            title="Click to toggle I-Kit (3m / 15m) applicability"
            onClick={() => handleToggleIkit(row)}
            className="cursor-pointer"
          >
            <Badge
              variant="outline"
              className={
                isValid
                  ? "text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 hover:bg-emerald-100"
                  : "text-[10px] font-medium bg-muted/50 text-muted-foreground border-border hover:bg-muted"
              }
            >
              {isValid ? "Valid (3m / 15m)" : "Not Applicable"}
            </Badge>
          </button>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="flex items-center justify-end">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
            onClick={() => {
              setSelectedTestForEdit(row);
              setIsEditTestOpen(true);
            }}
          >
            <Edit className="h-3.5 w-3.5" />
            <span>Edit</span>
          </Button>
        </div>
      ),
    },
  ];

  // User KPI counts
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.active === 1).length;
  const adminUsers = users.filter((u) => u.role_code === "SUPER_ADMIN" || u.role_code === "INC").length;
  const techUsers = users.filter((u) => u.role_code === "TECH" || u.role_code === "OPR").length;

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
          description="Enterprise laboratory management, apparatus configuration, and RBAC user credential governance"
          breadcrumbs={[{ label: "Dashboard", href: "/" }, { label: "Admin & Control" }]}
        />

        {/* Administration Navigation Tabs */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-card border">
            <TabsTrigger value="users" className="gap-2 text-xs">
              <Users className="h-3.5 w-3.5" />
              <span>User & Password Governance</span>
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-bold">
                {users.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="labs" className="gap-2 text-xs">
              <Building2 className="h-3.5 w-3.5" />
              <span>Registered Laboratories</span>
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-muted font-semibold">
                {labs.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="facilities" className="gap-2 text-xs">
              <Layers className="h-3.5 w-3.5" />
              <span>Chambers & Testing Apparatus</span>
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-muted font-semibold">
                {facilities.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="tests" className="gap-2 text-xs">
              <Clock className="h-3.5 w-3.5" />
              <span>Test Master</span>
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-muted font-semibold">
                {testMaster.length}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: USERS & PASSWORD MANAGEMENT */}
          <TabsContent value="users" className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card className="border shadow-2xs">
                <CardHeader className="p-3 pb-1">
                  <CardDescription className="text-[11px] font-medium">Total Registered Users</CardDescription>
                  <CardTitle className="text-xl font-bold font-mono text-foreground">{totalUsers}</CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0 text-[10px] text-muted-foreground">
                  Enterprise-wide accounts
                </CardContent>
              </Card>

              <Card className="border shadow-2xs">
                <CardHeader className="p-3 pb-1">
                  <CardDescription className="text-[11px] font-medium">Active Accounts</CardDescription>
                  <CardTitle className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    {activeUsers}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0 text-[10px] text-muted-foreground">
                  Authorized to authenticate
                </CardContent>
              </Card>

              <Card className="border shadow-2xs">
                <CardHeader className="p-3 pb-1">
                  <CardDescription className="text-[11px] font-medium">Admins & Incharges</CardDescription>
                  <CardTitle className="text-xl font-bold font-mono text-cyan-600 dark:text-cyan-400">
                    {adminUsers}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0 text-[10px] text-muted-foreground">
                  System & chamber authority
                </CardContent>
              </Card>

              <Card className="border shadow-2xs">
                <CardHeader className="p-3 pb-1">
                  <CardDescription className="text-[11px] font-medium">Technicians & Operators</CardDescription>
                  <CardTitle className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400">
                    {techUsers}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0 text-[10px] text-muted-foreground">
                  Test execution PICs
                </CardContent>
              </Card>
            </div>

            {/* Users Data Table */}
            <div className="space-y-3">
              <SectionHeader
                title="Enterprise User Directory & Credentials"
                description="Manage employee accounts, role assignments, department affiliations, and authentication credentials"
                actions={
                  <Button
                    size="sm"
                    className="text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs cursor-pointer"
                    onClick={() => {
                      setSelectedUserForEdit(null);
                      setIsAddEditOpen(true);
                    }}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Add New User</span>
                  </Button>
                }
              />

              <DataTable
                data={users}
                columns={userColumns}
                pageSizeOptions={[5, 10, 20, 50]}
                defaultPageSize={10}
                enableExport={true}
                exportFileName="IFB_Laboratory_Users"
                searchPlaceholder="Search by name, email, employee code, department..."
                isLoading={loading}
              />
            </div>
          </TabsContent>

          {/* TAB 2: REGISTERED LABORATORIES */}
          <TabsContent value="labs" className="space-y-6">
            <div className="space-y-3">
              <SectionHeader
                title="Registered Enterprise Laboratories"
                description="Central master list of independent laboratory facilities running on lab_db"
                actions={
                  <Button size="sm" variant="outline" className="text-xs gap-1.5 cursor-pointer">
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
          </TabsContent>

          {/* TAB 3: CHAMBERS & TESTING APPARATUS */}
          <TabsContent value="facilities" className="space-y-6">
            <div className="space-y-3">
              <SectionHeader
                title="Chambers & Testing Apparatus"
                description="Registered testing chambers, calorimeters, and psychrometric stations"
                actions={
                  <Button size="sm" variant="outline" className="text-xs gap-1.5 cursor-pointer">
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
          </TabsContent>

          {/* TAB 4: TEST MASTER DURATIONS */}
          <TabsContent value="tests" className="space-y-6">
            <div className="space-y-3">
              <SectionHeader
                title="Test Master — Standard Durations & I-Kit"
                description="Edit standard test run times, preparation durations, and I-Kit (3m / 15m) applicability"
                actions={
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Category:</span>
                    <Select value={testCategoryFilter} onValueChange={(val) => setTestCategoryFilter(val ?? "ALL")}>
                      <SelectTrigger className="h-8 w-[220px] text-xs">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Categories</SelectItem>
                        {Array.from(
                          new Set(testMaster.map((t) => t.category_name).filter(Boolean))
                        ).map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                }
              />

              <DataTable
                data={
                  testCategoryFilter === "ALL"
                    ? testMaster
                    : testMaster.filter((t) => t.category_name === testCategoryFilter)
                }
                columns={testMasterColumns}
                pageSizeOptions={[10, 20, 55]}
                defaultPageSize={10}
                enableExport={true}
                exportFileName="IFB_Test_Master"
                searchPlaceholder="Search test code, test name, category..."
                isLoading={loading}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Test Master Time Modal */}
      <EditTestTimeDialog
        test={selectedTestForEdit}
        isOpen={isEditTestOpen}
        onClose={() => {
          setIsEditTestOpen(false);
          setSelectedTestForEdit(null);
        }}
        onSuccess={fetchTestMaster}
      />

      {/* Add / Edit User Modal */}
      <AddEditUserDialog
        user={selectedUserForEdit}
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setSelectedUserForEdit(null);
        }}
        onSuccess={fetchUsers}
        roles={roles}
        labs={labs}
        isCurrentUserSuperAdmin={effectiveRole === "SUPER_ADMIN"}
      />

      {/* Reset Password Modal */}
      <ResetPasswordDialog
        user={selectedUserForPwd}
        isOpen={isResetPwdOpen}
        onClose={() => {
          setIsResetPwdOpen(false);
          setSelectedUserForPwd(null);
        }}
        onSuccess={fetchUsers}
        isCurrentUserSuperAdmin={effectiveRole === "SUPER_ADMIN"}
      />
    </PermissionGuard>
  );
}
