"use client";

import { useCallback, useEffect, useState } from "react";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { TenantPlanModal } from "@/components/platform/TenantPlanModal";
import { useFlash } from "@/components/flash/FlashProvider";
import { copy } from "@/lib/copy";
import {
  getPlatformOrganizations,
  getPlatformPlans,
  patchPlatformOrganization,
} from "@/lib/api";
import type { BillingPlan, OrganizationSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const t = copy.platform.tenants;

function OrgStatusBadge({ status }: { status: string }) {
  const active = status === "active";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
        active
          ? "bg-success-muted text-success border border-success-border"
          : "bg-hover text-muted border border-border",
      )}
    >
      {active ? t.statusActive : t.statusSuspended}
    </span>
  );
}

export default function PlatformTenantsPage() {
  const flash = useFlash();
  const [orgs, setOrgs] = useState<OrganizationSummary[]>([]);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [planOrg, setPlanOrg] = useState<OrganizationSummary | null>(null);

  const load = useCallback(async () => {
    const [o, p] = await Promise.all([
      getPlatformOrganizations(),
      getPlatformPlans(),
    ]);
    setOrgs(o);
    setPlans(p);
  }, []);

  useEffect(() => {
    load().catch((e) =>
      flash.showError(e instanceof Error ? e.message : "Gagal memuat"),
    );
  }, [load, flash]);

  async function toggleSuspend(o: OrganizationSummary) {
    if (o.status === "active" && !window.confirm(t.suspendConfirm)) {
      return;
    }
    const next = o.status === "active" ? "suspended" : "active";
    try {
      await patchPlatformOrganization(o.id, { status: next });
      flash.showSuccess(next === "suspended" ? "Usaha ditangguhkan" : "Usaha diaktifkan");
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal");
    }
  }

  function formatPlanCell(o: OrganizationSummary) {
    const exp = o.planExpiresAt
      ? new Date(o.planExpiresAt).toLocaleDateString("id-ID")
      : null;
    return (
      <div>
        <div className="font-medium">{o.planName}</div>
        {exp && <div className="text-xs text-muted">s/d {exp}</div>}
      </div>
    );
  }

  return (
    <AppPage>
      <PageHeader title="Tenant" subtitle={t.pageSubtitle} />
      <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="border-b border-border bg-hover/80 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">{t.colBusiness}</th>
              <th className="px-4 py-3 font-medium">{t.colCode}</th>
              <th className="px-4 py-3 font-medium">{t.colPlan}</th>
              <th className="px-4 py-3 font-medium">{t.colBranches}</th>
              <th className="px-4 py-3 font-medium">{t.colUsers}</th>
              <th className="px-4 py-3 font-medium">{t.colStatus}</th>
              <th className="px-4 py-3 font-medium">{t.colActions}</th>
            </tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id} className="border-t border-border transition-colors hover:bg-hover/50">
                <td className="px-4 py-3 font-medium">{o.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">{o.slug}</td>
                <td className="px-4 py-3">{formatPlanCell(o)}</td>
                <td className="px-4 py-3">{o.branchCount}</td>
                <td className="px-4 py-3">{o.userCount}</td>
                <td className="px-4 py-3">
                  <OrgStatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setPlanOrg(o)}
                    >
                      {t.btnAssignPlan}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void toggleSuspend(o)}
                    >
                      {o.status === "active" ? t.btnSuspend : t.btnActivate}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TenantPlanModal
        open={planOrg != null}
        org={planOrg}
        plans={plans}
        onClose={() => setPlanOrg(null)}
        onSaved={() => {
          flash.showSuccess(t.planSaved);
          void load();
        }}
      />
    </AppPage>
  );
}