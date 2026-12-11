"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import { useFlash } from "@/components/flash/FlashProvider";
import { AdminListStack } from "@/components/ui/AdminListStack";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { AdminListRow } from "@/components/ui/AdminListRow";
import { filterByQuery } from "@/lib/filterByQuery";
import {
  formatRupiah,
  getAdminBalanceSources,
  getMe,
  patchOpeningBalance,
  setTargetBalance,
} from "@/lib/api";
import type { BalanceSourceAdmin } from "@/lib/types";

function AdminSaldoContent() {
  const flash = useFlash();
  const router = useRouter();
  const [sources, setSources] = useState<BalanceSourceAdmin[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [openingModal, setOpeningModal] = useState<BalanceSourceAdmin | null>(
    null,
  );
  const [adjustModal, setAdjustModal] = useState<BalanceSourceAdmin | null>(
    null,
  );
  const [openingValue, setOpeningValue] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [adjustNote, setAdjustNote] = useState("");

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    setSources(await getAdminBalanceSources());
  }, [router]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  const filtered = useMemo(
    () => filterByQuery(sources, search, (s) => [s.name, s.kind]),
    [sources, search],
  );

  async function saveOpening(e: React.FormEvent) {
    e.preventDefault();
    if (!openingModal) return;
    setSaving(true);
    try {
      await patchOpeningBalance(openingModal.id, openingValue || "0");
      flash.showSuccess("Saldo awal disimpan");
      setOpeningModal(null);
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function saveTarget(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustModal) return;
    setSaving(true);
    try {
      await setTargetBalance(adjustModal.id, targetValue || "0", adjustNote);
      flash.showSuccess("Saldo disesuaikan");
      setAdjustModal(null);
      await load();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyesuaikan");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;

  return (
    <PageContainer>
      <PageHeader title="Kelola saldo sumber" subtitle={a.saldoSubtitle} />

      <div className="mt-6">
        <SearchInput value={search} onChange={setSearch} placeholder={a.searchPlaceholder} />
      </div>

      <AdminListStack className="mt-4">
        {filtered.map((s) => (
          <AdminListRow
            key={s.id}
            title={s.name}
            meta={
              <>
                {s.kind} · Saldo sekarang {formatRupiah(s.currentBalance)}
              </>
            }
            actions={
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setOpeningModal(s);
                    setOpeningValue(s.openingBalance);
                  }}
                >
                  {a.saveOpening}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAdjustModal(s);
                    setTargetValue(s.currentBalance);
                    setAdjustNote("");
                  }}
                >
                  {a.adjustBalance}
                </Button>
              </>
            }
          />
        ))}
      </AdminListStack>

      <FormModal
        open={openingModal !== null}
        title={openingModal ? `Saldo awal — ${openingModal.name}` : "Saldo awal"}
        onClose={() => setOpeningModal(null)}
        onSubmit={saveOpening}
        submitting={saving}
      >
        <Field label="Saldo awal" htmlFor="open-modal" hint={a.openingHint}>
          <input
            id="open-modal"
            type="number"
            placeholder="1000000"
            className={inputClassName()}
            value={openingValue}
            onChange={(e) => setOpeningValue(e.target.value)}
          />
        </Field>
      </FormModal>

      <FormModal
        open={adjustModal !== null}
        title={adjustModal ? `Sesuaikan — ${adjustModal.name}` : "Sesuaikan saldo"}
        onClose={() => setAdjustModal(null)}
        onSubmit={saveTarget}
        submitting={saving}
      >
        <Field label="Sesuaikan ke saldo sekarang" htmlFor="tgt-modal" hint={a.targetHint}>
          <input
            id="tgt-modal"
            type="number"
            placeholder="500000"
            className={inputClassName()}
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
          />
        </Field>
        <Field label="Catatan penyesuaian" htmlFor="note-modal" optional>
          <input
            id="note-modal"
            placeholder={a.notePlaceholder}
            className={inputClassName()}
            value={adjustNote}
            onChange={(e) => setAdjustNote(e.target.value)}
          />
        </Field>
      </FormModal>
    </PageContainer>
  );
}

export default function AdminSaldoPage() {
  return (
    <AuthGate>
      <AdminSaldoContent />
    </AuthGate>
  );
}