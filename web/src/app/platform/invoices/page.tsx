"use client";

import { useEffect, useState } from "react";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { useFlash } from "@/components/flash/FlashProvider";
import { formatRupiah, getPlatformInvoices } from "@/lib/api";
import type { BillingInvoice } from "@/lib/types";

export default function PlatformInvoicesPage() {
  const flash = useFlash();
  const [list, setList] = useState<BillingInvoice[]>([]);

  useEffect(() => {
    getPlatformInvoices()
      .then(setList)
      .catch((e) =>
        flash.showError(e instanceof Error ? e.message : "Gagal memuat"),
      );
  }, [flash]);

  return (
    <AppPage>
      <PageHeader title="Pembayaran" subtitle="Riwayat invoice semua tenant" />
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="bg-hover text-muted">
            <tr>
              <th className="px-3 py-2">Usaha</th>
              <th className="px-3 py-2">Paket</th>
              <th className="px-3 py-2">Nominal</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Order</th>
            </tr>
          </thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id} className="border-t border-border">
                <td className="px-3 py-2">{i.organizationName ?? "—"}</td>
                <td className="px-3 py-2">{i.planCode}</td>
                <td className="px-3 py-2">{formatRupiah(i.amountIdr)}</td>
                <td className="px-3 py-2">{i.status}</td>
                <td className="px-3 py-2 font-mono text-xs">{i.midtransOrderId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppPage>
  );
}