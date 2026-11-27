"use client";

import React, { useState } from "react";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/hooks/use-notification";
import { KeyRound, Eye, EyeOff, Sparkles, Check, X, ShieldAlert } from "lucide-react";

export interface ResetPasswordDialogProps {
  user: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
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

  // Shuffle
  return pwd
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
}

export function ResetPasswordDialog({
  user,
  isOpen,
  onClose,
  onSuccess,
  isCurrentUserSuperAdmin = false,
}: ResetPasswordDialogProps) {
  const isTargetSuperAdmin = user?.role_code === "SUPER_ADMIN";
  const isLocked = isTargetSuperAdmin && !isCurrentUserSuperAdmin;
  const { notify } = useNotification();
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const criteria = {
    minLength: newPassword.length >= 8,
    hasUppercase: /[A-Z]/.test(newPassword),
    hasLowercase: /[a-z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
  };

  const isCriteriaMet = Object.values(criteria).every(Boolean);

  const handleGenerate = () => {
    const generated = generateSecurePassword();
    setNewPassword(generated);
    setShowPassword(true);
  };

  const handleSubmit = async () => {
    if (!user?.id) return;
    if (isLocked) {
      notify("WARNING", "Permission Denied", "Credentials for Super Administrator accounts can only be reset by a Super Administrator.");
      return;
    }
    if (!isCriteriaMet) {
      notify("WARNING", "Insecure Password", "Please satisfy all password criteria before resetting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          new_password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset password");
      }

      notify("SUCCESS", "Password Reset", `Password for ${user.full_name} has been updated.`);
      setNewPassword("");
      onClose();
      onSuccess?.();
    } catch (err: any) {
      notify("ERROR", "Reset Failed", err.message || "Failed to reset password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppDialog
      isOpen={isOpen}
      onClose={() => {
        setNewPassword("");
        onClose();
      }}
      title={isLocked ? `Reset Password (Protected): ${user?.full_name}` : `Reset Password: ${user?.full_name || "User"}`}
      description={
        isLocked
          ? "This account has Super Administrator privileges and is locked from credential reset by other roles."
          : "Assign a new secure enterprise credential. The user will be required to authenticate with this password on their next sign-in."
      }
      size="md"
      primaryActionLabel={isLocked ? "Account Locked" : "Confirm Password Reset"}
      primaryActionVariant={isLocked ? "outline" : "default"}
      primaryActionDisabled={isLocked || !isCriteriaMet || submitting}
      isLoading={submitting}
      onPrimaryAction={handleSubmit}
    >
      <div className="space-y-4 pt-1">
        {isLocked && (
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="text-xs">
              <span className="font-semibold">Security Lock:</span> Super Administrator credentials can only be reset by a Super Administrator.
            </div>
          </div>
        )}

        {/* User context card */}
        <div className="bg-muted/40 border rounded-lg p-3 flex items-center justify-between text-xs">
          <div>
            <div className="font-semibold text-foreground">{user?.full_name}</div>
            <div className="text-muted-foreground">{user?.email}</div>
          </div>
          <div className="font-mono text-[11px] bg-card px-2 py-1 rounded border">
            Emp: {user?.employee_code}
          </div>
        </div>

        {/* Password input & generator */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              New Password <span className="text-destructive">*</span>
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleGenerate}
              className="h-6 text-[11px] text-primary hover:text-primary gap-1 px-1.5 cursor-pointer"
              disabled={isLocked}
            >
              <Sparkles className="h-3 w-3" />
              <span>Generate Strong</span>
            </Button>
          </div>

          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new strong password..."
              className="text-xs pr-10 font-mono tracking-wide"
              disabled={isLocked}
              autoFocus={!isLocked}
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
        </div>

        {/* Live Criteria Checklist */}
        <div className="bg-muted/30 border rounded-lg p-3 text-[11px] space-y-1.5">
          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5 pb-1 border-b">
            <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Enterprise Security Criteria</span>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1">
            <div className={`flex items-center gap-1.5 ${criteria.minLength ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
              {criteria.minLength ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-50" />}
              <span>At least 8 characters</span>
            </div>
            <div className={`flex items-center gap-1.5 ${criteria.hasUppercase ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
              {criteria.hasUppercase ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-50" />}
              <span>1+ uppercase letter (A-Z)</span>
            </div>
            <div className={`flex items-center gap-1.5 ${criteria.hasLowercase ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
              {criteria.hasLowercase ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-50" />}
              <span>1+ lowercase letter (a-z)</span>
            </div>
            <div className={`flex items-center gap-1.5 ${criteria.hasNumber ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
              {criteria.hasNumber ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-50" />}
              <span>1+ number (0-9)</span>
            </div>
            <div className={`col-span-2 flex items-center gap-1.5 ${criteria.hasSpecial ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
              {criteria.hasSpecial ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-50" />}
              <span>1+ special character (!@#$%^&*)</span>
            </div>
          </div>
        </div>
      </div>
    </AppDialog>
  );
}
