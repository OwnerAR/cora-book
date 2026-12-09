"use client";

import { useCallback, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  formatRupiah,
  getBalanceSources,
  getConsignmentPayables,
  recordConsignmentSale,
  settleConsignmentPayable,
} from "@/lib/api";
import type { BalanceSource, ConsignmentPayable } from "@/lib/types";

function TitipJualContent() {
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [payables, setPayables] = useState<ConsignmentPayable[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [cashId, setCashId] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [itemNote, setItemNote] = useState("");
  const [saleAmount, setSaleAmount] = useState("");
  const [commission, setCommission] = useState("");

  const loadPayables = useCallback(async () => {
    setPayables(await getConsignmentPayables("open"));
  }, []);

  useAsyncMount(async (isActive) => {
    try {
      const b = await getBalanceSources();
      if (!isActive()) return;
      setSources(b);
      const cash = b.find((x) => x.kind === "cash");
      if (cash) setCashId(cash.id);
      await loadPayables();
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [loadPayables]);

  const cashSources = sources.filter((s) => s.kind === "cash");

  async function onSale(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await recordConsignmentSale({
        supplierName: supplierName.trim(),
        itemNote: itemNote.trim(),
        saleAmount,
        commission,
        cashSourceId: cashId,
      });
      setOk("Penjualan titip tercatat — komisi masuk kas, hutang modal tercatat");
      setSupplierName("");
      setItemNote("");
      setSaleAmount("");
      setCommission("");
      await loadPayables();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSettle(id: string, modal: string) {
    if (!confirm(`Setor modal ${formatRupiah(modal)} dari kas?`)) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await settleConsignmentPayable(id, { cashSourceId: cashId });
      setOk("Modal disetor — hutang lunas");
      await loadPayables();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal setor");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <PageHeader
        title="Titip jual"
        subtitle="Catat laku barang titip — komisi ke kas, modal ditagih penitip nanti."
      />
      {error && <Alert variant="error">{error}</Alert>}
      {ok && <Alert variant="success">{ok}</Alert>}

      <form
        onSubmit={onSale}
        className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4"
      >
        <h2 className="text-sm font-semibold text-zinc-800">Barang laku</h2>
        <Field label="Kas penerima komisi" htmlFor="titip-cash">
          <select
            id="titip-cash"
            className={selectClassName()}
            value={cashId}
            onChange={(e) => setCashId(e.target.value)}
            required
          >
            {cashSources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nama penitip" htmlFor="titip-supplier">
          <input
            id="titip-supplier"
            required
            className={inputClassName()}
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder="Supplier parfum"
          />
        </Field>
        <Field label="Barang / catatan" htmlFor="titip-item">
          <input
            id="titip-item"
            className={inputClassName()}
            value={itemNote}
            onChange={(e) => setItemNote(e.target.value)}
            placeholder="Parfum 50ml"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Harga laku (Rp)" htmlFor="titip-sale">
            <input
              id="titip-sale"
              type="number"
              min="1"
              required
              className={inputClassName()}
              value={saleAmount}
              onChange={(e) => setSaleAmount(e.target.value)}
            />
          </Field>
          <Field label="Komisi konter (Rp)" htmlFor="titip-commission">
            <input
              id="titip-commission"
              type="number"
              min="0"
              required
              className={inputClassName()}
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
            />
          </Field>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-lg bg-zinc-900 text-sm text-white"
        >
          Catat laku
        </button>
      </form>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">
          Hutang modal (belum disetor)
        </h2>
        <ul className="divide-y rounded-xl border border-zinc-200 bg-white">
          {payables.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-zinc-500">
              Tidak ada hutang titip terbuka.
            </li>
          )}
          {payables.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 px-4 py-3">
              <div>
                <p className="font-medium text-zinc-900">
                  {p.supplierName}
                  {p.itemNote ? ` — ${p.itemNote}` : ""}
                </p>
                <p className="text-sm text-zinc-600">
                  Laku {formatRupiah(p.saleAmount)} · komisi{" "}
                  {formatRupiah(p.commission)} · hutang modal{" "}
                  {formatRupiah(p.modalAmount)}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                className="self-start text-sm font-medium text-zinc-900 underline"
                onClick={() => void onSettle(p.id, p.modalAmount)}
              >
                Setor modal
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function TitipJualPage() {
  return (
    <AuthGate>
      <TitipJualContent />
    </AuthGate>
  );
}