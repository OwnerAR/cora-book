"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClassName, selectClassName } from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { copy } from "@/lib/copy";
import { btnPrimary } from "@/lib/uiClasses";
import { filterByQuery } from "@/lib/filterByQuery";
import {
  createFeeRecommendation,
  deleteFeeRecommendation,
  formatRupiah,
  getAdminFeeRecommendations,
  getMe,
  getProductTypes,
  patchFeeRecommendation,
  productTypeLabel,
} from "@/lib/api";
import { useAsyncMount } from "@/lib/useAsyncMount";
import type { FeeRecommendation, ProductType } from "@/lib/types";

function AdminFeeRecContent() {
  const router = useRouter();
  const a = copy.admin;
  const [rules, setRules] = useState<FeeRecommendation[]>([]);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [productType, setProductType] = useState("pulsa");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [recommendedFee, setRecommendedFee] = useState("");

  const [editRow, setEditRow] = useState<FeeRecommendation | null>(null);
  const [editProductType, setEditProductType] = useState("pulsa");
  const [editAmountMin, setEditAmountMin] = useState("");
  const [editAmountMax, setEditAmountMax] = useState("");
  const [editRecommendedFee, setEditRecommendedFee] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FeeRecommendation | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const [list, p] = await Promise.all([
      getAdminFeeRecommendations(),
      getProductTypes(),
    ]);
    setRules(list);
    setProductTypes(p);
    if (p.length > 0) {
      setProductType((prev) =>
        p.some((x) => x.value === prev) ? prev : p[0].value,
      );
    }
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

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createFeeRecommendation({
        productType,
        amountMin: amountMin.trim(),
        amountMax: amountMax.trim(),
        recommendedFee: recommendedFee.trim(),
      });
      setAmountMin("");
      setAmountMax("");
      setRecommendedFee("");
      setCreateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(r: FeeRecommendation) {
    setEditRow(r);
    setEditProductType(r.productType);
    setEditAmountMin(r.amountMin);
    setEditAmountMax(r.amountMax);
    setEditRecommendedFee(r.recommendedFee);
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editRow) return;
    setError(null);
    setSaving(true);
    try {
      await patchFeeRecommendation(editRow.id, {
        productType: editProductType,
        amountMin: editAmountMin.trim(),
        amountMax: editAmountMax.trim(),
        recommendedFee: editRecommendedFee.trim(),
      });
      setEditRow(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    setSaving(true);
    try {
      await deleteFeeRecommendation(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
    } finally {
      setSaving(false);
    }
  }

  function rangeLabel(r: FeeRecommendation) {
    return `${formatRupiah(r.amountMin)} – ${formatRupiah(r.amountMax)}`;
  }

  const filteredRules = useMemo(
    () =>
      filterByQuery(rules, search, (r) => [
        productTypeLabel(r.productType, productTypes),
        rangeLabel(r),
      ]),
    [rules, search, productTypes],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Rekomendasi komisi" subtitle={a.feeRecSubtitle} />
      {error && (
        <div className="mt-2">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder={a.searchPlaceholder} />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className={btnPrimary}
        >
          + {a.addFeeRule}
        </button>
      </div>

      <FormModal
        open={createOpen}
        title="Tambah aturan"
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreate}
        submitting={saving}
      >
        <Field
          label="Jenis transaksi"
          htmlFor="fee-product"
          hint={a.feeRecRangeHint}
        >
          <select
            id="fee-product"
            className={selectClassName()}
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
          >
            {productTypes.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label={a.feeRecAmountMin} htmlFor="fee-min">
            <input
              id="fee-min"
              type="number"
              min="0"
              step="1"
              required
              className={inputClassName()}
              value={amountMin}
              onChange={(e) => setAmountMin(e.target.value)}
              placeholder="1000"
            />
          </Field>
          <Field label={a.feeRecAmountMax} htmlFor="fee-max">
            <input
              id="fee-max"
              type="number"
              min="0"
              step="1"
              required
              className={inputClassName()}
              value={amountMax}
              onChange={(e) => setAmountMax(e.target.value)}
              placeholder="50000"
            />
          </Field>
          <Field label={a.feeRecFee} htmlFor="fee-rec">
            <input
              id="fee-rec"
              type="number"
              min="0"
              step="1"
              required
              className={inputClassName()}
              value={recommendedFee}
              onChange={(e) => setRecommendedFee(e.target.value)}
              placeholder="2000"
            />
          </Field>
        </div>
      </FormModal>

      <ul className="mt-8 divide-y rounded-xl border border-zinc-200 bg-white">
        {filteredRules.length === 0 && (
          <li className="px-4 py-6 text-sm text-zinc-500">
            Belum ada aturan. Tambahkan lewat tombol di atas.
          </li>
        )}
        {filteredRules.map((r) => (
          <li
            key={r.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium text-zinc-900">
                {productTypeLabel(r.productType, productTypes)}
              </p>
              <p className="text-sm text-zinc-600">
                {rangeLabel(r)} → komisi {formatRupiah(r.recommendedFee)}
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <button
                type="button"
                className="text-zinc-700 hover:underline"
                onClick={() => openEdit(r)}
              >
                Ubah
              </button>
              <button
                type="button"
                className="text-red-700 hover:underline"
                onClick={() => setDeleteTarget(r)}
              >
                Hapus
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal
        open={editRow !== null}
        title="Ubah rekomendasi"
        onClose={() => setEditRow(null)}
      >
        <form onSubmit={onSaveEdit} className="flex flex-col gap-3">
          <Field label="Jenis transaksi" htmlFor="edit-fee-product">
            <select
              id="edit-fee-product"
              className={selectClassName()}
              value={editProductType}
              onChange={(e) => setEditProductType(e.target.value)}
            >
              {productTypes.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label={a.feeRecAmountMin} htmlFor="edit-fee-min">
              <input
                id="edit-fee-min"
                type="number"
                min="0"
                step="1"
                required
                className={inputClassName()}
                value={editAmountMin}
                onChange={(e) => setEditAmountMin(e.target.value)}
              />
            </Field>
            <Field label={a.feeRecAmountMax} htmlFor="edit-fee-max">
              <input
                id="edit-fee-max"
                type="number"
                min="0"
                step="1"
                required
                className={inputClassName()}
                value={editAmountMax}
                onChange={(e) => setEditAmountMax(e.target.value)}
              />
            </Field>
            <Field label={a.feeRecFee} htmlFor="edit-fee-rec">
              <input
                id="edit-fee-rec"
                type="number"
                min="0"
                step="1"
                required
                className={inputClassName()}
                value={editRecommendedFee}
                onChange={(e) => setEditRecommendedFee(e.target.value)}
              />
            </Field>
          </div>
          <button
            type="submit"
            disabled={saving}
            className={btnPrimary}
          >
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Hapus aturan"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="mb-4 text-sm text-zinc-600">{a.feeRecDeleteConfirm}</p>
        {deleteTarget && (
          <p className="mb-4 text-sm text-zinc-900">
            {productTypeLabel(deleteTarget.productType, productTypes)} —{" "}
            {rangeLabel(deleteTarget)}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-11 flex-1 rounded-lg border border-zinc-300 py-2 text-sm"
            onClick={() => setDeleteTarget(null)}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            className="min-h-11 flex-1 rounded-lg bg-red-700 py-2 text-sm text-white disabled:opacity-60"
            onClick={() => void onConfirmDelete()}
          >
            {saving ? "Menghapus…" : "Hapus"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminRekomendasiKomisiPage() {
  return (
    <AuthGate>
      <AdminFeeRecContent />
    </AuthGate>
  );
}