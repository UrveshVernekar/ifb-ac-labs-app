"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export interface AppDialogProps {
  open?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onPrimaryAction?: () => void | Promise<void>;
  onSecondaryAction?: () => void;
  primaryActionVariant?: "default" | "destructive" | "outline" | "secondary";
  primaryActionDisabled?: boolean;
  isLoading?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  maxWidth?: string;
  closeOnOutsideClick?: boolean;
}

export function AppDialog({
  open,
  isOpen,
  onOpenChange,
  onClose,
  title,
  description,
  children,
  footer,
  primaryActionLabel,
  secondaryActionLabel = "Cancel",
  onPrimaryAction,
  onSecondaryAction,
  primaryActionVariant = "default",
  primaryActionDisabled = false,
  isLoading = false,
  size = "md",
  maxWidth,
  closeOnOutsideClick = true,
}: AppDialogProps) {
  const isCurrentlyOpen = open ?? isOpen ?? false;

  const handleOpenChange = (val: boolean) => {
    if (!closeOnOutsideClick && !val && isLoading) return;
    onOpenChange?.(val);
    if (!val) {
      onClose?.();
    }
  };

  const sizeClasses = {
    sm: "max-w-sm sm:max-w-sm",
    md: "max-w-lg sm:max-w-lg",
    lg: "max-w-2xl sm:max-w-2xl",
    xl: "max-w-4xl sm:max-w-4xl",
    full: "max-w-[95vw] sm:max-w-[95vw] max-h-[95vh]",
  };

  const handleSecondary = () => {
    if (onSecondaryAction) {
      onSecondaryAction();
    } else {
      handleOpenChange(false);
    }
  };

  const appliedClass = maxWidth || sizeClasses[size];

  return (
    <Dialog open={isCurrentlyOpen} onOpenChange={handleOpenChange}>
      <DialogContent className={`${appliedClass} overflow-y-auto max-h-[90vh]`}>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
          {description && <DialogDescription className="text-xs">{description}</DialogDescription>}
        </DialogHeader>

        <div className="py-2 text-sm">{children}</div>

        {footer ? (
          <DialogFooter>{footer}</DialogFooter>
        ) : primaryActionLabel ? (
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSecondary}
              disabled={isLoading}
              className="text-xs"
            >
              {secondaryActionLabel}
            </Button>
            <Button
              type="button"
              variant={primaryActionVariant}
              size="sm"
              onClick={onPrimaryAction}
              disabled={isLoading || primaryActionDisabled}
              className="text-xs gap-1.5"
            >
              {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{primaryActionLabel}</span>
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// Specialized Reusable Confirmation Dialog
export interface ConfirmDialogProps {
  open?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  cancelText?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  isOpen,
  onOpenChange,
  onClose,
  title,
  message,
  confirmLabel,
  confirmText,
  cancelLabel,
  cancelText,
  variant = "destructive",
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const isCurrentlyOpen = open ?? isOpen ?? false;
  const primaryText = confirmText || confirmLabel || "Confirm";
  const secondaryText = cancelText || cancelLabel || "Cancel";

  return (
    <AppDialog
      open={isCurrentlyOpen}
      onOpenChange={onOpenChange}
      onClose={onClose}
      title={title}
      size="sm"
      primaryActionLabel={primaryText}
      secondaryActionLabel={secondaryText}
      primaryActionVariant={variant}
      isLoading={isLoading}
      onPrimaryAction={onConfirm}
    >
      <p className="text-xs text-muted-foreground leading-relaxed">{message}</p>
    </AppDialog>
  );
}
