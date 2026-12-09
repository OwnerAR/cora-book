"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-brand font-medium text-white hover:bg-brand-hover",
  secondary:
    "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50",
  danger: "bg-red-700 font-medium text-white hover:bg-red-800",
  ghost:
    "min-h-0 border-0 bg-transparent px-0 py-0 text-zinc-700 hover:underline",
};

function cn(...parts: (string | undefined | false)[]) {
  return parts.filter(Boolean).join(" ");
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
};

export function Button({
  variant = "primary",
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
        !isGhost && "min-h-11 rounded-lg px-4 py-2 text-sm",
        !isGhost && fullWidth && "w-full py-3",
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