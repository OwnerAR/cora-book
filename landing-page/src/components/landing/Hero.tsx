import Link from "next/link";
import { RegisterCta } from "@/components/landing/RegisterCta";
import { appUrl } from "@/lib/app-url";
import { copy } from "@/lib/copy";

type Props = {
  publicRegistrationEnabled: boolean;
};

export function Hero({ publicRegistrationEnabled }: Props) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(42,69,112,0.06),transparent)]" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <p className="text-sm font-medium text-brand">{copy.hero.eyebrow}</p>
          <h1 className="mt-3 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {copy.hero.title}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-lg text-muted">
            {copy.hero.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <RegisterCta
              publicRegistrationEnabled={publicRegistrationEnabled}
              variant="primary"
            />
            <Link
              href={appUrl("/login")}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium transition hover:bg-hover"
            >
              {copy.hero.ctaSecondary}
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div
      className="rounded-2xl border border-border bg-background p-4 shadow-lg"
      aria-hidden
    >
      <div className="rounded-xl border border-brand-subtle-border bg-brand-subtle p-4">
        <p className="text-xs text-muted">Sisa saldo hari ini</p>
        <p className="mt-1 text-2xl font-semibold text-brand">Rp 4.250.000</p>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex justify-between rounded-lg bg-hover px-3 py-2">
          <span>Saldo Payzone</span>
          <span className="font-medium">Rp 2.100.000</span>
        </li>
        <li className="flex justify-between rounded-lg bg-hover px-3 py-2">
          <span>Kas fisik</span>
          <span className="font-medium">Rp 850.000</span>
        </li>
        <li className="flex justify-between rounded-lg bg-hover px-3 py-2">
          <span>Bank BCA</span>
          <span className="font-medium">Rp 1.300.000</span>
        </li>
      </ul>
      <div className="mt-3 flex gap-2">
        <span className="rounded-full bg-hover px-2 py-0.5 text-xs font-medium text-success">
          Uang masuk · Pulsa
        </span>
        <span className="rounded-full bg-hover px-2 py-0.5 text-xs font-medium text-info">
          +Rp 5.000 untung
        </span>
      </div>
    </div>
  );
}