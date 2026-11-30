"use client";

import React, { useState, useEffect } from "react";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { FormField } from "@/components/common/form/form-field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotification } from "@/hooks/use-notification";
import { Eye, EyeOff, Sparkles, UserPlus, UserCog, ShieldAlert, Lock } from "lucide-react";

export interface AddEditUserDialogProps {
  user: any | null; // null = Add, object = Edit
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  roles: any[];
  labs: any[];
  isCurrentUserSuperAdmin?: boolean;
}

function generateSecurePassword(): string {
  const uppers = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowers = "abcdefghjkmnpqrstuvwxyz";
  const nums = "23456789";
  const specials = "!@#$%^&*";

  let pwd = "";
  pwd += uppers[Math.floor(Math.random() * uppers.length)];
  pwd += uppers[Math.floor(Math.random() * uppers.length)];
  pwd += lowers[Math.floor(Math.random() * lowers.length)];
  pwd += lowers[Math.floor(Math.random() * lowers.length)];
  pwd += nums[Math.floor(Math.random() * nums.length)];
  pwd += nums[Math.floor(Math.random() * nums.length)];
  pwd += specials[Math.floor(Math.random() * specials.length)];
  pwd += specials[Math.floor(Math.random() * specials.length)];

  return pwd
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
}

export function AddEditUserDialog({
  user,
  isOpen,
  onClose,
  onSuccess,
  roles,
  labs,
  isCurrentUserSuperAdmin = false,
}: AddEditUserDialogProps) {
  const isEdit = Boolean(user?.id);
  const isTargetSuperAdmin = user?.role_code === "SUPER_ADMIN";
  const isLocked = isTargetSuperAdmin && !isCurrentUserSuperAdmin;
  const { notify } = useNotification();

  // Non-super-admins cannot assign the SUPER_ADMIN role
  const availableRoles = isCurrentUserSuperAdmin
    ? roles
    : roles.filter((r) => r.role_code !== "SUPER_ADMIN");

  const [fullName, setFullName] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [roleId, setRoleId] = useState<string>("");
  const [labId, setLabId] = useState<string>("1");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setEmployeeCode(user.employee_code || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setDepartment(user.department || "");
      const foundRoleId = user.role_id
        ? String(user.role_id)
        : user.role_code
        ? String(roles.find((r) => r.role_code === user.role_code)?.id || "")
        : "";
      setRoleId(foundRoleId || (availableRoles[0]?.id ? String(availableRoles[0].id) : "8"));
      setLabId(user.lab_id ? String(user.lab_id) : (labs[0]?.id ? String(labs[0].id) : "1"));
      setActive(user.active === 1 || user.active === true);
      setPassword("");
    } else {
      setFullName("");
      setEmployeeCode("");
      setEmail("");
      setPhone("");
      setDepartment("");
      const defaultRole = availableRoles.find((r) => r.role_code === "REQ") || availableRoles[0];
      setRoleId(defaultRole?.id ? String(defaultRole.id) : "8");
      setLabId(labs[0]?.id ? String(labs[0].id) : "1");
      setActive(true);
      setPassword(generateSecurePassword());
    }
  }, [user, isOpen, roles, labs, isCurrentUserSuperAdmin]);

  const handleGeneratePassword = () => {
    const pwd = generateSecurePassword();
    setPassword(pwd);
    setShowPassword(true);
  };

  const handleSubmit = async () => {
    if (isLocked) {
      notify("WARNING", "Permission Denied", "Super Admin accounts are locked and can only be modified by a Super Administrator.");
      return;
    }

    if (!fullName.trim()) {
      notify("WARNING", "Missing Field", "Full name is required.");
      return;
    }
    if (!employeeCode.trim()) {
      notify("WARNING", "Missing Field", "Employee code is required.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      notify("WARNING", "Invalid Email", "Please enter a valid enterprise email address.");
      return;
    }
    if (!roleId) {
      notify("WARNING", "Role Required", "Please select an assigned role.");
      return;
    }
    if (!isEdit && !password) {
      notify("WARNING", "Password Required", "Please enter or generate an initial password.");
      return;
    }

    setSubmitting(true);
    try {
      const url = isEdit ? `/api/admin/users/${user.id}` : "/api/admin/users";
      const method = isEdit ? "PATCH" : "POST";
      const payload: any = {
        full_name: fullName.trim(),
        employee_code: employeeCode.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        department: department.trim() || "General Engineering",
        role_id: Number(roleId),
        lab_id: Number(labId) || 1,
        active: active ? 1 : 0,
      };

      if (!isEdit) {
        payload.password = password;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to ${isEdit ? "update" : "create"} user`);
      }

      notify(
        "SUCCESS",
        isEdit ? "User Updated" : "User Created",
        isEdit
          ? `Account details for ${fullName} updated successfully.`
          : `New account created for ${fullName} (${employeeCode}).`
      );

      onClose();
      onSuccess?.();
    } catch (err: any) {
      notify("ERROR", "Operation Failed", err.message || "An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isLocked ? `View User (Protected): ${user?.full_name}` : isEdit ? `Edit User: ${user?.full_name}` : "Add New User Account"}
      description={
        isLocked
          ? "This account has Super Administrator privileges and is locked from modification by other roles."
          : isEdit
          ? "Update identity, department, role, or station assignment."
          : "Create a new authenticated enterprise account with credentials and RBAC access."
      }
      size="lg"
      primaryActionLabel={isLocked ? "Account Locked" : isEdit ? "Save Changes" : "Create User Account"}
      primaryActionVariant={isLocked ? "outline" : "default"}
      primaryActionDisabled={isLocked || submitting}
      isLoading={submitting}
      onPrimaryAction={handleSubmit}
    >
      <div className="space-y-4 pt-1 text-xs">
        {isLocked && (
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="text-xs">
              <span className="font-semibold">Security Lock:</span> Super Administrator profiles cannot be edited or modified by lower administrative roles.
            </div>
          </div>
        )}

        {/* Row 1: Full Name & Employee Code */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Full Name" required>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ramesh Parab"
              className="text-xs"
              disabled={isLocked}
            />
          </FormField>

          <FormField label="Employee Code" required>
            <Input
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
              placeholder="e.g. 10010045"
              className="text-xs font-mono"
              disabled={isLocked}
            />
          </FormField>
        </div>

        {/* Row 2: Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Work Email Address" required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. ramesh.p@ifbappliances.com"
              className="text-xs"
              disabled={isLocked}
            />
          </FormField>

          <FormField label="Phone Number">
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="text-xs"
              disabled={isLocked}
            />
          </FormField>
        </div>

        {/* Row 3: Department & Role */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Department / Functional Area">
            <Input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. DQA Lab / R&D Engineering"
              className="text-xs"
              disabled={isLocked}
            />
          </FormField>

          <FormField label="Primary System Role" required>
            <Select value={roleId} onValueChange={(val) => setRoleId(val || "")} disabled={isLocked}>
              <SelectTrigger className="text-xs">
                <SelectValue placeholder="Select role assignment...">
                  {(val) => {
                    if (!val) return "Select role assignment...";
                    const allRoles = roles.length > 0 ? roles : availableRoles;
                    const matchedRole = allRoles.find((r) => String(r.id) === String(val) || r.role_code === String(val));
                    return matchedRole ? `${matchedRole.role_name} (${matchedRole.role_code})` : val;
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(isLocked ? roles : availableRoles).map((r) => (
                  <SelectItem key={r.id} value={String(r.id)} className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{r.role_name}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">({r.role_code})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>

        {/* Row 4: Assigned Lab */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Default Laboratory Assignment">
            <Select value={labId} onValueChange={(val) => setLabId(val || "1")} disabled={isLocked}>
              <SelectTrigger className="text-xs">
                <SelectValue placeholder="Select primary lab...">
                  {(val) => {
                    if (!val) return "Select primary lab...";
                    const matchedLab = labs.find((l) => String(l.id) === String(val) || l.lab_code === String(val));
                    return matchedLab ? `${matchedLab.lab_code} — ${matchedLab.lab_name}` : val;
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {labs.map((l) => (
                  <SelectItem key={l.id} value={String(l.id)} className="text-xs">
                    {l.lab_code} — {l.lab_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="flex items-center space-x-2 pt-6">
            <Checkbox
              id="user-active"
              checked={active}
              onCheckedChange={(checked) => setActive(Boolean(checked))}
              disabled={isLocked}
            />
            <label
              htmlFor="user-active"
              className="text-xs font-medium text-foreground cursor-pointer select-none leading-none"
            >
              Account Active (User can authenticate)
            </label>
          </div>
        </div>

        {/* Initial Password (only for Add) */}
        {!isEdit && (
          <div className="pt-2 border-t space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">
                Initial Account Password <span className="text-destructive">*</span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleGeneratePassword}
                className="h-6 text-[11px] text-primary gap-1 px-1.5 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                <span>Generate Strong</span>
              </Button>
            </div>

            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate strong password..."
                className="text-xs pr-10 font-mono tracking-wide"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Minimum 8 characters with uppercase, lowercase, numbers, and special symbols.
            </p>
          </div>
        )}
      </div>
    </AppDialog>
  );
}
