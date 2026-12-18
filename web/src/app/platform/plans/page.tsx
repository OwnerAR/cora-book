"use client";

import { useCallback, useEffect, useState } from "react";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Button } from "@/components/ui/Button";
import { useFlash } from "@/components/flash/FlashProvider";
import { getPlatformPlans, savePlatformPlan } from "@/lib/api";
import type { BillingPlan } from "@/lib/types";

export default function PlatformPlansPage() {
  const flash = useFlash();
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [editing, setEditing] = useState<BillingPlan | null>(null);

  const load = useCallback(async () => {
    setPlans(await getPlatformPlans());
  }, []);

  useEffect(() => {
    load().catch((e) =>
      flash.showError(e instanceof Error ? e.message : "Gagal memuat"),
    );
  }, [load, flash]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      await savePlatformPlan(editing.id, editing);
      flash.showSuccess("Paket disimpan");
      setEditing(null);
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  return (
    <AppPage>
      <PageHeader title="Paket harga" subtitle="Katalog untuk checkout Midtrans" />
      <ul className="space-y-2">
        {plans.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
          >
            <span>
              <strong>{p.name}</strong> ({p.code}) — Rp {p.priceIdr.toLocaleString("id-ID")} /{" "}
              {p.durationDays} hari · {p.maxBranches} cabang · {p.maxUsers} user
            </span>
            <Button type="button" size="sm" variant="secondary" onClick={() => setEditing({ ...p })}>
              Edit
            </Button>
          </li>
        ))}
      </ul>
      {editing && (
        <form onSubmit={save} className="mt-6 max-w-md space-y-3 rounded-lg border border-border p-4">
          <Field label="Kode" htmlFor="pc">
            <input id="pc" className={inputClassName()} value={editing.code} readOnly={!!editing.id} onChange={(e) => setEditing({ ...editing, code: e.target.value })} />
          </Field>
          <Field label="Nama" htmlFor="pn">
            <input id="pn" className={inputClassName()} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
          </Field>
          <Field label="Harga (IDR)" htmlFor="pp">
            <input id="pp" type="number" className={inputClassName()} value={editing.priceIdr} onChange={(e) => setEditing({ ...editing, priceIdr: Number(e.target.value) })} />
          </Field>
          <Field label="Durasi (hari)" htmlFor="pd">
            <input id="pd" type="number" className={inputClassName()} value={editing.durationDays} onChange={(e) => setEditing({ ...editing, durationDays: Number(e.target.value) })} />
          </Field>
          <Field label="Maks cabang" htmlFor="pb">
            <input id="pb" type="number" className={inputClassName()} value={editing.maxBranches} onChange={(e) => setEditing({ ...editing, maxBranches: Number(e.target.value) })} />
          </Field>
          <Field label="Maks user" htmlFor="pu">
            <input id="pu" type="number" className={inputClassName()} value={editing.maxUsers} onChange={(e) => setEditing({ ...editing, maxUsers: Number(e.target.value) })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />
            Aktif di checkout
          </label>
          <div className="flex gap-2">
            <Button type="submit">Simpan</Button>
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
          </div>
        </form>
      )}
    </AppPage>
  );
}