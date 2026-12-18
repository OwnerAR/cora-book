"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-brand font-medium text-white shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:ring-offset-2",
  secondary:
    "border border-border bg-surface text-foreground hover:bg-hover",
  danger: "bg-red-700 font-medium text-white hover:bg-red-800",
  ghost:
    "min-h-0 border-0 bg-transparent px-2 py-1 text-foreground/80 underline-offset-2 hover:bg-hover hover:text-foreground hover:underline",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-8 rounded-md px-2.5 py-1 text-xs",
  md: "min-h-11 rounded-lg px-4 py-2 text-sm",
};

function cn(...parts: (string | undefined | false)[]) {
  return parts.filter(Boolean).join(" ");
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  loadingLabel = "Menyimpan…",
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const isGhost = variant === "ghost";
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        !isGhost && sizeClass[size],
        !isGhost && fullWidth && "w-full py-3",
        isGhost && size === "sm" && "text-xs",
        isGhost && size === "md" && "text-sm",
        variantClass[variant],
        !isGhost && "disabled:opacity-60",
        className,
      )}
      {...rest}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}