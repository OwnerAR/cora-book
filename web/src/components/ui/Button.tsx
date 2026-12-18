"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

/**
 * Konvensi ukuran: md = submit/CTA form; sm = toolbar tabel & modal; icon = top bar icon-only.
 */
export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "inline";
export type ButtonSize = "sm" | "md" | "icon";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-brand font-medium text-primary-foreground shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:ring-offset-2",
  secondary:
    "border border-border bg-surface font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 focus-visible:ring-offset-2",
  danger:
    "bg-red-700 font-medium text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30 focus-visible:ring-offset-2",
  ghost:
    "min-h-0 border-0 bg-transparent px-2 py-1 font-medium text-foreground/80 underline-offset-2 transition-colors hover:bg-hover hover:text-foreground hover:underline",
  inline:
    "min-h-0 border-0 bg-transparent p-0 text-sm text-muted underline underline-offset-2 transition-colors hover:text-foreground",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-8 rounded-md px-2.5 py-1 text-xs",
  md: "min-h-11 rounded-lg px-4 py-2 text-sm",
  icon: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg p-0 text-sm",
};

function cn(...parts: (string | undefined | false)[]) {
  return parts.filter(Boolean).join(" ");
}

export type ButtonClassOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonClassOptions = {}) {
  const isGhost = variant === "ghost";
  const isInline = variant === "inline";
  const sized = !(isGhost || isInline);
  return cn(
    sized && sizeClass[size],
    sized && fullWidth && "w-full",
    sized && fullWidth && size === "md" && "py-2.5",
    isGhost && size === "sm" && "text-xs",
    isGhost && (size === "md" || size === "icon") && "text-sm",
    variantClass[variant],
    sized && "disabled:opacity-60",
    className,
  );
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
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  ButtonClassOptions & {
    children: ReactNode;
    className?: string;
  };

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex items-center justify-center",
        buttonClassName({ variant, size, fullWidth, className }),
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}