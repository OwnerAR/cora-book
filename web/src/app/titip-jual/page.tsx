"use client";

import { useCallback, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { btnPrimary } from "@/lib/uiClasses";
import { filterByQuery } from "@/lib/filterByQuery";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  formatRupiah,
  getBalanceSources,
  getConsignmentPayables,
  getConsignmentStock,
  getMe,
  patchAdminConsignmentStock,
  receiveConsignmentStock,
  recordConsignmentSale,
  settleConsignmentPayable,
} from "@/lib/api";
import type { BalanceSource, ConsignmentPayable, ConsignmentStock, User } from "@/lib/types";

function TitipJualContent() {
  const [me, setMe] = useState<User | null>(null);
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [stock, setStock] = useState<ConsignmentStock[]>([]);
  const [payables, setPayables] = useState<ConsignmentPayable[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [cashId, setCashId] = useState("");
  const [recvSupplier, setRecvSupplier] = useState("");
  const [recvProduct, setRecvProduct] = useState("");
  const [recvQty, setRecvQty] = useState("1");
  const [recvNote, setRecvNote] = useState("");

  const [stockId, setStockId] = useState("");
  const [saleAmount, setSaleAmount] = useState("");
  const [commission, setCommission] = useState("");

  const [editRow, setEditRow] = useState<ConsignmentStock | null>(null);
  const [editQty, setEditQty] = useState("0");
  const [editNote, setEditNote] = useState("");
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [stockSearch, setStockSearch] = useState("");

  const loadStock = useCallback(async (all: boolean) => {
    setStock(await getConsignmentStock(all));
  }, []);

  const loadPayables = useCallback(async () => {
    setPayables(await getConsignmentPayables("open"));
  }, []);

  useAsyncMount(async (isActive) => {
    try {
      const [u, b] = await Promise.all([getMe(), getBalanceSources()]);
      if (!isActive()) return;
      setMe(u);
      setSources(b);
      const cash = b.find((x) => x.kind === "cash");
      if (cash) setCashId(cash.id);
      await loadStock(u.role === "admin");
      await loadPayables();
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [loadPayables, loadStock]);

  const cashSources = sources.filter((s) => s.kind === "cash");
  const stockWithQty = stock.filter((s) => s.qty > 0);

  const filteredStock = useMemo(
    () =>
      filterByQuery(stock, stockSearch, (s) => [
        s.supplierName,
        s.productName,
        s.note,
      ]),
    [stock, stockSearch],
  );

  async function onReceive(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await receiveConsignmentStock({
        supplierName: recvSupplier.trim(),
        productName: recvProduct.trim(),
        qty: Number(recvQty) || 1,
        note: recvNote.trim() || undefined,
      });
      setOk("Barang titip ditambahkan ke stok");
      setRecvSupplier("");
      setRecvProduct("");
      setRecvQty("1");
      setRecvNote("");
      setReceiveOpen(false);
      await loadStock(me?.role === "admin");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSale(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await recordConsignmentSale({
        stockId,
        saleAmount,
        commission,
        cashSourceId: cashId,
      });
      setOk("Laku tercatat — stok berkurang, hutang modal aktif");
      setSaleAmount("");
      setCommission("");
      setStockId("");
      await loadStock(me?.role === "admin");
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

  function openEdit(s: ConsignmentStock) {
    setEditRow(s);
    setEditQty(String(s.qty));
    setEditNote(s.note ?? "");
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editRow) return;
    setSaving(true);
    setError(null);
    try {
      await patchAdminConsignmentStock(editRow.id, {
        qty: Number(editQty),
        note: editNote.trim() || undefined,
      });
      setEditRow(null);
      setOk("Stok diperbarui");
      await loadStock(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <PageHeader
        title="Titip jual"
        subtitle="Terima barang, catat laku dari stok, setor modal ke penitip."
      />
      {error && <Alert variant="error">{error}</Alert>}
      {ok && <Alert variant="success">{ok}</Alert>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={stockSearch}
          onChange={setStockSearch}
          placeholder={copy.admin.searchPlaceholder}
        />
        <button
          type="button"
          onClick={() => setReceiveOpen(true)}
          className={btnPrimary}
        >
          + {copy.admin.receiveTitip}
        </button>
      </div>

      <FormModal
        open={receiveOpen}
        title="Terima titip"
        onClose={() => setReceiveOpen(false)}
        onSubmit={onReceive}
        submitting={saving}
      >
        <Field label="Nama penitip" htmlFor="recv-supplier">
          <input
            id="recv-supplier"
            required
            className={inputClassName()}
            value={recvSupplier}
            onChange={(e) => setRecvSupplier(e.target.value)}
          />
        </Field>
        <Field label="Nama produk" htmlFor="recv-product">
          <input
            id="recv-product"
            required
            className={inputClassName()}
            value={recvProduct}
            onChange={(e) => setRecvProduct(e.target.value)}
          />
        </Field>
        <Field label="Jumlah" htmlFor="recv-qty">
          <input
            id="recv-qty"
            type="number"
            min="1"
            required
            className={inputClassName()}
            value={recvQty}
            onChange={(e) => setRecvQty(e.target.value)}
          />
        </Field>
      </FormModal>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">Stok titip</h2>
        <ul className="divide-y rounded-xl border border-zinc-200 bg-white">
          {filteredStock.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-zinc-500">
              Belum ada stok titip.
            </li>
          )}
          {filteredStock.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-2 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-zinc-900">
                  {s.supplierName} — {s.productName}
                </p>
                <p className="text-zinc-600">Qty: {s.qty}</p>
              </div>
              {me?.role === "admin" && (
                <button
                  type="button"
                  className="text-zinc-700 underline"
                  onClick={() => openEdit(s)}
                >
                  Koreksi
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <form
        onSubmit={onSale}
        className="mt-8 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4"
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
        <Field label="Pilih barang" htmlFor="titip-stock">
          <select
            id="titip-stock"
            className={selectClassName()}
            value={stockId}
            onChange={(e) => setStockId(e.target.value)}
            required
          >
            <option value="">— Pilih —</option>
            {stockWithQty.map((s) => (
              <option key={s.id} value={s.id}>
                {s.supplierName} — {s.productName} (stok {s.qty})
              </option>
            ))}
          </select>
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
          disabled={saving || stockWithQty.length === 0}
          className={btnPrimary}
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
                  {formatRupiah(p.commission)} · hutang{" "}
                  {formatRupiah(p.modalAmount)}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                className="self-start text-sm font-medium underline"
                onClick={() => void onSettle(p.id, p.modalAmount)}
              >
                Setor modal
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Modal
        open={editRow !== null}
        title="Koreksi stok (admin)"
        onClose={() => setEditRow(null)}
      >
        <form onSubmit={onSaveEdit} className="flex flex-col gap-3">
          <Field label="Qty" htmlFor="edit-qty">
            <input
              id="edit-qty"
              type="number"
              min="0"
              required
              className={inputClassName()}
              value={editQty}
              onChange={(e) => setEditQty(e.target.value)}
            />
          </Field>
          <Field label="Catatan" htmlFor="edit-note" optional>
            <input
              id="edit-note"
              className={inputClassName()}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
            />
          </Field>
          <button
            type="submit"
            disabled={saving}
            className={btnPrimary}
          >
            Simpan
          </button>
        </form>
      </Modal>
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