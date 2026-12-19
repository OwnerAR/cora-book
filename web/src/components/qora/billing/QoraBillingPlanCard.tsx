"use client";

import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/qora-alert";
import { Progress } from "@/components/ui/progress-bar";
import { formatRupiah } from "@/lib/api";
import { copy } from "@/lib/copy";
import type { BillingPlan, BillingStatus } from "@/lib/types";
import { cn } from "@/utils";

const b = copy.billingPage;
const a = copy.admin;

function usagePercent(used: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(100, Math.round((used / max) * 100));
}

export function QoraBillingPlanCard({
  status,
  activePlan,
  className,
}: {
  status: BillingStatus;
  activePlan?: BillingPlan;
  className?: string;
}) {
  const expiresLabel = status.planExpiresAt
    ? new Date(status.planExpiresAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : b.unlimitedPlan;

  const priceLabel =
    activePlan && activePlan.priceIdr > 0
      ? `${formatRupiah(activePlan.priceIdr)} / ${activePlan.durationDays} hari`
      : b.freePlanPrice;

  return (
    <div className={cn("space-y-4", className)}>
      {status.writeBlocked && (
        <Alert variant="error">
          {b.writeBlockedAlert.replace("{days}", String(status.graceDays))}
        </Alert>
      )}
      {!status.onlinePaymentEnabled && (
        <Alert variant="info">{a.billingOnlinePaymentDisabled}</Alert>
      )}

      <Card className="rounded-2xl border border-gray-200 p-5 sm:p-6 dark:border-gray-700 dark:bg-white/3">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
          {b.planDetailsTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {b.planDetailsSubtitle}
        </p>

        <div className="mt-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">
              {status.planName}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{priceLabel}</p>
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            <span className="text-gray-500 dark:text-gray-400">{b.renewalLabel}: </span>
            {expiresLabel}
          </div>
        </div>

        <div className="mt-8 space-y-5">
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">{b.branchUsage}</span>
              <span className="font-medium text-gray-800 dark:text-white/90">
                {status.branchCount} / {status.maxBranches}
              </span>
            </div>
            <Progress value={usagePercent(status.branchCount, status.maxBranches)} />
          </div>
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">{b.userUsage}</span>
              <span className="font-medium text-gray-800 dark:text-white/90">
                {status.userCount} / {status.maxUsers}
              </span>
            </div>
            <Progress value={usagePercent(status.userCount, status.maxUsers)} />
          </div>
        </div>

        <div className="mt-8 border-t border-gray-100 pt-6 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">
            {b.benefitsTitle}
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-gray-600 dark:text-gray-300">
            {b.benefits.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}