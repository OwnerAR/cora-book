"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { btnPrimary } from "@/lib/uiClasses";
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
  const router = useRouter();
  const [sources, setSources] = useState<BalanceSourceAdmin[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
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
        setError(e instanceof Error ? e.message : "Gagal memuat");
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
    setError(null);
    setOk(null);
    try {
      await patchOpeningBalance(openingModal.id, openingValue || "0");
      setOk("Saldo awal disimpan");
      setOpeningModal(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function saveTarget(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustModal) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await setTargetBalance(adjustModal.id, targetValue || "0", adjustNote);
      setOk("Saldo disesuaikan");
      setAdjustModal(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyesuaikan");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Kelola saldo sumber" subtitle={a.saldoSubtitle} />
      {error && (
        <div className="mt-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {ok && (
        <div className="mt-3">
          <Alert variant="success">{ok}</Alert>
        </div>
      )}

      <div className="mt-6">
        <SearchInput value={search} onChange={setSearch} placeholder={a.searchPlaceholder} />
      </div>

      <ul className="mt-4 space-y-4">
        {filtered.map((s) => (
          <li
            key={s.id}
            className="rounded-xl border border-zinc-200 bg-white p-4"
          >
            <p className="font-medium text-zinc-900">{s.name}</p>
            <p className="text-sm text-zinc-500">
              {s.kind} · Saldo sekarang {formatRupiah(s.currentBalance)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpeningModal(s);
                  setOpeningValue(s.openingBalance);
                }}
                className="text-sm text-zinc-800 underline"
              >
                {a.saveOpening}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdjustModal(s);
                  setTargetValue(s.currentBalance);
                  setAdjustNote("");
                }}
                className={btnPrimary}
              >
                {a.adjustBalance}
              </button>
            </div>
          </li>
        ))}
      </ul>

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
    </div>
  );
}

export default function AdminSaldoPage() {
  return (
    <AuthGate>
      <AdminSaldoContent />
    </AuthGate>
  );
}