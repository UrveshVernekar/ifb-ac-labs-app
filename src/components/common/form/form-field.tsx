import React from "react";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  description,
  children,
  className = "",
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={htmlFor}
          className="text-xs font-semibold tracking-tight text-foreground"
        >
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </label>
      </div>

      {children}

      {description && !error && (
        <p className="text-[11px] text-muted-foreground leading-normal">{description}</p>
      )}

      {error && (
        <p className="text-[11px] font-medium text-destructive leading-normal">{error}</p>
      )}
    </div>
  );
}
