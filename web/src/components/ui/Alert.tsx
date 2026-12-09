import type { ReactNode } from "react";

const variants = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-success-border bg-success-muted text-success",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  info: "border-info-border bg-info-muted text-info",
} as const;

export function Alert({
  variant = "info",
  children,
}: {
  variant?: keyof typeof variants;
  children: ReactNode;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${variants[variant]}`}
    >
      {children}
    </div>
  );
}