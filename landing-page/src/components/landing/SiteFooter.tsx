import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { appUrl } from "@/lib/app-url";
import { copy } from "@/lib/copy";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <BrandLogo className="h-7" />
          <p className="mt-2 max-w-sm text-sm text-muted">{copy.footer.tagline}</p>
        </div>
        <Link
          href={appUrl("/login")}
          className="text-sm font-medium text-brand hover:underline"
        >
          {copy.footer.login}
        </Link>
      </div>
      <p className="mx-auto mt-8 max-w-6xl px-4 text-center text-xs text-muted sm:px-6">
        © {year} Qora Book
      </p>
    </footer>
  );
}