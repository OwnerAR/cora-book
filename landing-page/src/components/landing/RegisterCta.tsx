import Link from "next/link";
import { appUrl } from "@/lib/app-url";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

type Props = {
  publicRegistrationEnabled: boolean;
  variant?: "primary" | "secondary" | "nav";
  className?: string;
};

export function RegisterCta({
  publicRegistrationEnabled,
  variant = "primary",
  className,
}: Props) {
  if (!publicRegistrationEnabled) {
    if (variant === "nav") {
      return (
        <span className={cn("text-sm text-muted", className)}>{copy.nav.contact}</span>
      );
    }
    return null;
  }

  const href = appUrl("/daftar");
  const label = variant === "primary" ? copy.hero.ctaPrimary : copy.nav.register;

  const styles = {
    primary:
      "inline-flex items-center justify-center rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-brand-hover",
    secondary:
      "inline-flex items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium transition hover:bg-hover",
    nav: "inline-flex items-center justify-center rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-primary-foreground transition hover:bg-brand-hover",
  };

  return (
    <Link href={href} className={cn(styles[variant], className)}>
      {label}
    </Link>
  );
}