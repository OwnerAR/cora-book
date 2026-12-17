"use client";

import { useCallback, useEffect, useState } from "react";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { useFlash } from "@/components/flash/FlashProvider";
import {
  getPlatformOrganizations,
  getPlatformPlans,
  patchPlatformOrganization,
} from "@/lib/api";
import type { BillingPlan, OrganizationSummary } from "@/lib/types";

export default function PlatformTenantsPage() {
  const flash = useFlash();
  const [orgs, setOrgs] = useState<OrganizationSummary[]>([]);
  const [plans, setPlans] = useState<BillingPlan[]>([]);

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
    const next = o.status === "active" ? "suspended" : "active";
    try {
      await patchPlatformOrganization(o.id, { status: next });
      flash.showSuccess(next === "suspended" ? "Usaha ditangguhkan" : "Usaha diaktifkan");
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal");
    }
  }

  return (
    <AppPage>
      <PageHeader title="Tenant" subtitle="Kelola usaha konter yang terdaftar" />
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-hover text-muted">
            <tr>
              <th className="px-3 py-2">Usaha</th>
              <th className="px-3 py-2">Kode</th>
              <th className="px-3 py-2">Paket</th>
              <th className="px-3 py-2">Cabang</th>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="px-3 py-2 font-medium">{o.name}</td>
                <td className="px-3 py-2 font-mono text-xs">{o.slug}</td>
                <td className="px-3 py-2">{o.planName}</td>
                <td className="px-3 py-2">{o.branchCount}</td>
                <td className="px-3 py-2">{o.userCount}</td>
                <td className="px-3 py-2">{o.status}</td>
                <td className="px-3 py-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => void toggleSuspend(o)}
                  >
                    {o.status === "active" ? "Suspend" : "Aktifkan"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Paket manual: pilih plan ID di API PATCH (UI lanjutan). Paket:{" "}
        {plans.map((p) => p.code).join(", ")}
      </p>
    </AppPage>
  );
}