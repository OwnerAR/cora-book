"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppPage } from "@/components/layout/AppPage";
import { PageHeader } from "@/components/ui/PageHeader";
import ComponentCard from "@/components/common/component-card";
import { VariantCostSellFields } from "@/components/qora/inventory/VariantCostSellFields";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/qora-field";
import { createAdminVariant, getMe } from "@/lib/api";
import { copy } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";

const v = copy.variantsPage;
const a = copy.admin;

function TambahVarianContent() {
  const flash = useFlash();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [vName, setVName] = useState("");
  const [vProvider, setVProvider] = useState("Telkomsel");
  const [vType, setVType] = useState("voucher_blank");
  const [vCost, setVCost] = useState("");
  const [vSell, setVSell] = useState("");

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      if (me.role !== "admin") router.replace("/");
    } catch {
      if (isActive()) router.replace("/login");
    }
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAdminVariant({
        name: vName,
        provider: vProvider,
        variantType: vType,
        costPrice: vCost,
        defaultSellPrice: vSell || undefined,
      });
      flash.showSuccess(v.addSuccess);
      router.push("/admin/stok-voucher/varian");
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppPage width="wide">
      <div className="mb-4 text-sm">
        <Link
          href="/admin/stok-voucher/varian"
          className="text-gray-500 hover:text-brand-500 dark:text-gray-400"
        >
          ← {v.backToList}
        </Link>
      </div>
      <PageHeader title={v.addTitle} subtitle={v.addSubtitle} />

      <form onSubmit={onSubmit} className="mt-6 max-w-3xl">
        <ComponentCard title={v.formCardTitle} desc={v.formCardDesc}>
          <Field label="Nama varian" htmlFor="var-name" hint={a.variantNameHint}>
            <input
              id="var-name"
              required
              placeholder="Voucher kosong Telkomsel"
              className={inputClassName()}
              value={vName}
              onChange={(e) => setVName(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Jenis" htmlFor="var-type" hint="Kosong / jadi / aksesoris / bensin eceran.">
              <select
                id="var-type"
                className={selectClassName()}
                value={vType}
                onChange={(e) => setVType(e.target.value)}
              >
                <option value="voucher_blank">Voucher kosong</option>
                <option value="voucher_ready">Voucher sudah jadi</option>
                <option value="accessory">Aksesoris</option>
                <option value="fuel_retail">Bensin eceran</option>
              </select>
            </Field>
            <Field label="Provider" htmlFor="var-provider" hint="Mis. Telkomsel, XL.">
              <input
                id="var-provider"
                placeholder="Telkomsel"
                className={inputClassName()}
                value={vProvider}
                onChange={(e) => setVProvider(e.target.value)}
              />
            </Field>
          </div>
          <VariantCostSellFields
            cost={vCost}
            sell={vSell}
            onCost={setVCost}
            onSell={setVSell}
          />
          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" loading={saving}>
              {v.saveButton}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push("/admin/stok-voucher/varian")}
            >
              {v.cancelButton}
            </Button>
          </div>
        </ComponentCard>
      </form>
    </AppPage>
  );
}

export default function TambahVarianPage() {
  return (
    <AuthGate>
      <TambahVarianContent />
    </AuthGate>
  );
}