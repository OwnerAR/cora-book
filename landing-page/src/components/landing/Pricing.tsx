import Link from "next/link";
import type { PublicBillingPlan } from "@/lib/api";
import { appUrl } from "@/lib/app-url";
import { copy } from "@/lib/copy";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  plans: PublicBillingPlan[] | null;
  publicRegistrationEnabled: boolean;
};

export function Pricing({ plans, publicRegistrationEnabled }: Props) {
  const list = plans ?? [];
  const highlightIndex =
    list.length >= 3 ? 1 : list.length === 2 ? 1 : list.length === 1 ? 0 : -1;

  return (
    <section id="harga" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight">{copy.pricing.title}</h2>
          <p className="mt-3 text-muted">{copy.pricing.subtitle}</p>
        </div>

        {plans === null ? (
          <p className="mt-8 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
            {copy.pricing.error}
          </p>
        ) : list.length === 0 ? (
          <p className="mt-8 text-sm text-muted">Belum ada paket aktif.</p>
        ) : (
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {list.map((plan, index) => (
              <li
                key={plan.code}
                className={cn(
                  "flex flex-col rounded-xl border bg-surface p-6 shadow-sm",
                  index === highlightIndex
                    ? "border-brand-subtle-border bg-brand-subtle/40 ring-1 ring-brand-subtle-border"
                    : "border-border",
                )}
              >
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <p className="mt-3 text-3xl font-bold tracking-tight">
                  {plan.priceIdr <= 0 ? copy.pricing.free : formatRupiah(plan.priceIdr)}
                </p>
                <p className="text-sm text-muted">
                  {plan.priceIdr <= 0 || plan.durationDays <= 0
                    ? copy.pricing.unlimitedDuration
                    : copy.pricing.perMonth}
                </p>
                <ul className="mt-6 flex-1 space-y-2 text-sm text-muted">
                  <li>
                    Hingga <strong className="text-foreground">{plan.maxBranches}</strong>{" "}
                    {copy.pricing.branches}
                  </li>
                  <li>
                    Hingga <strong className="text-foreground">{plan.maxUsers}</strong>{" "}
                    {copy.pricing.users}
                  </li>
                </ul>
                {publicRegistrationEnabled ? (
                  <Link
                    href={appUrl("/daftar")}
                    className={cn(
                      "mt-6 inline-flex justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition",
                      index === highlightIndex
                        ? "bg-brand text-primary-foreground hover:bg-brand-hover"
                        : "border border-border hover:bg-hover",
                    )}
                  >
                    {copy.pricing.cta}
                  </Link>
                ) : (
                  <span className="mt-6 text-center text-sm text-muted">{copy.nav.contact}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}