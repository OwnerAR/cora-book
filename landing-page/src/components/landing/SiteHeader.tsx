import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { RegisterCta } from "@/components/landing/RegisterCta";
import { appUrl } from "@/lib/app-url";
import { copy } from "@/lib/copy";

type Props = {
  publicRegistrationEnabled: boolean;
};

export function SiteHeader({ publicRegistrationEnabled }: Props) {
  const navLink =
    "text-sm text-muted transition hover:text-foreground";

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="Beranda Qora Book">
          <BrandLogo />
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Utama">
          <a href="#fitur" className={navLink}>
            {copy.nav.features}
          </a>
          <a href="#harga" className={navLink}>
            {copy.nav.pricing}
          </a>
          <a href="#faq" className={navLink}>
            {copy.nav.faq}
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={appUrl("/login")}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-hover"
          >
            {copy.nav.login}
          </Link>
          <RegisterCta
            publicRegistrationEnabled={publicRegistrationEnabled}
            variant="nav"
          />
        </div>
      </div>
    </header>
  );
}