"use client";

import { Button } from "@/components/ui/ta-button";
import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/api";
import { copy } from "@/lib/copy";
import type { BillingPlan } from "@/lib/types";

const b = copy.billingPage;
const a = copy.admin;

export function QoraBillingUpgradeSection({
  plans,
  payOnline,
  onCheckout,
}: {
  plans: BillingPlan[];
  payOnline: boolean;
  onCheckout: (planCode: string) => void;
}) {
  if (plans.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
        {b.upgradeTitle}
      </h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {b.upgradeSubtitle}
      </p>
      <ul className="mt-4 space-y-3">
        {plans.map((plan) => (
          <li key={plan.id}>
            <Card className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700 dark:bg-white/3">
              <div>
                <p className="font-medium text-gray-800 dark:text-white/90">
                  {plan.name}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {formatRupiah(plan.priceIdr)} / {plan.durationDays} hari
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={!payOnline}
                onClick={() => onCheckout(plan.code)}
              >
                {payOnline ? a.billingPayButton : a.billingPayButtonDisabled}
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}