import { ButtonLink } from "@/components/ui/Button";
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
  const size = variant === "nav" ? "sm" : "md";
  const buttonVariant = variant === "secondary" ? "secondary" : "primary";

  return (
    <ButtonLink
      href={href}
      variant={buttonVariant}
      size={size}
      className={className}
    >
      {label}
    </ButtonLink>
  );
}