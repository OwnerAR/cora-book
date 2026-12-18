import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** md = CTA; sm = header nav; icon = icon-only toolbar */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "icon";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-brand font-medium text-primary-foreground shadow-sm transition-colors hover:bg-brand-hover",
  secondary:
    "border border-border bg-surface font-medium text-foreground transition-colors hover:bg-hover",
  ghost:
    "min-h-0 border-0 bg-transparent font-medium text-foreground transition-colors hover:bg-hover",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-8 rounded-lg px-3 py-1.5 text-sm",
  md: "min-h-11 rounded-lg px-5 py-2.5 text-sm",
  icon: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg p-0 text-sm",
};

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
  return cn(
    !isGhost && sizeClass[size],
    !isGhost && fullWidth && "w-full",
    isGhost && size === "sm" && "px-3 py-1.5 text-sm",
    isGhost && size === "md" && "px-3 py-2 text-sm",
    variantClass[variant],
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonClassOptions & {
    children: ReactNode;
  };

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {children}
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