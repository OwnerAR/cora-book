"use client";

import { useCallback, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  FormSection,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { copy, productTypeHint } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  createTransaction,
  formatRupiah,
  getBalances,
  getProductTypes,
  getBalanceSources,
  getTransactions,
  productTypeLabel,
} from "@/lib/api";
import type {
  BalanceSource,
  BalanceSummary,
  ProductType,
  Transaction,
} from "@/lib/types";

const t = copy.transaction;

export function Dashboard() {
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [balances, setBalances] = useState<BalanceSummary[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [balanceSourceId, setBalanceSourceId] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [productType, setProductType] = useState("pulsa");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("0");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  const applyDashboard = useCallback(async (isActive: () => boolean) => {
    const [s, b, tx, p] = await Promise.all([
      getBalanceSources(),
      getBalances(),
      getTransactions(),
      getProductTypes(),
    ]);
    if (!isActive()) return;
    setSources(s);
    setBalances(b);
    setTransactions(tx);
    setProductTypes(p);
    if (p.length > 0) {
      setProductType((prev) =>
        p.some((x) => x.value === prev) ? prev : p[0].value,
      );
    }
    setBalanceSourceId((prev) => prev || s[0]?.id || "");
  }, []);

  useAsyncMount(async (isActive) => {
    try {
      await applyDashboard(isActive);
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : t.errorGeneric);
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [applyDashboard]);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await applyDashboard(() => true);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [applyDashboard]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createTransaction({
        balanceSourceId,
        direction,
        productType,
        amount,
        fee: fee || "0",
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      setAmount("");
      setFee("0");
      setExternalRef("");
      setNote("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-center text-zinc-600 py-12">Memuat Qora Book…</p>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
      <PageHeader title="Qora Book" subtitle={t.pageSubtitle} />

      {error && <Alert variant="error">{error}</Alert>}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">
          Sisa saldo per sumber
        </h2>
        {balances.length === 0 ? (
          <EmptyState title={t.emptySourcesTitle}>{t.emptySourcesBody}</EmptyState>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {balances.map((b) => (
              <li
                key={b.balanceSourceId}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3"
              >
                <p className="text-sm text-zinc-600">{b.balanceSourceName}</p>
                <p className="text-lg font-semibold text-zinc-900">
                  {formatRupiah(b.balance)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-800">Catat transaksi</h2>
        {sources.length === 0 ? (
          <InputEmptyInForm />
        ) : (
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-5">
            <FormSection title="Sumber & arah">
              <Field
                label="Sumber saldo"
                htmlFor="tx-source"
                hint={t.balanceSourceHint}
              >
                <select
                  id="tx-source"
                  className={selectClassName()}
                  value={balanceSourceId}
                  onChange={(e) => setBalanceSourceId(e.target.value)}
                  required
                >
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Arah uang"
                htmlFor="tx-direction"
                hint={t.directionHint}
              >
                <select
                  id="tx-direction"
                  className={selectClassName()}
                  value={direction}
                  onChange={(e) =>
                    setDirection(e.target.value as "in" | "out")
                  }
                >
                  <option value="in">Uang masuk</option>
                  <option value="out">Uang keluar</option>
                </select>
              </Field>
            </FormSection>

            <FormSection title="Jenis layanan">
              <Field
                label="Jenis transaksi"
                htmlFor="tx-type"
                hint={productTypeHint(productType)}
              >
                <select
                  id="tx-type"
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
            </FormSection>

            <FormSection title="Nominal">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field
                  label="Nominal (Rp)"
                  htmlFor="tx-amount"
                  hint={t.amountHint}
                >
                  <input
                    id="tx-amount"
                    type="number"
                    min="1"
                    step="1"
                    required
                    placeholder={t.amountPlaceholder}
                    className={inputClassName()}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </Field>
                <Field
                  label={t.feeLabel}
                  htmlFor="tx-fee"
                  hint={t.feeHint}
                >
                  <input
                    id="tx-fee"
                    type="number"
                    min="0"
                    step="1"
                    placeholder={t.feePlaceholder}
                    className={inputClassName()}
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                  />
                </Field>
              </div>
            </FormSection>

            <FormSection title="Tambahan">
              <Field
                label="ID transaksi PPOB"
                htmlFor="tx-ref"
                optional
                hint={t.externalRefHint}
              >
                <input
                  id="tx-ref"
                  className={inputClassName()}
                  placeholder={t.externalRefPlaceholder}
                  value={externalRef}
                  onChange={(e) => setExternalRef(e.target.value)}
                />
              </Field>
              <Field
                label="Catatan"
                htmlFor="tx-note"
                optional
                hint={t.noteHint}
              >
                <input
                  id="tx-note"
                  className={inputClassName()}
                  placeholder={t.notePlaceholder}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </FormSection>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
            >
              {submitting ? "Menyimpan…" : "Simpan transaksi"}
            </button>
          </form>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">
          Transaksi terakhir
        </h2>
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {transactions.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-zinc-500">
              Belum ada transaksi — catat transaksi pertama di atas.
            </li>
          )}
          {transactions.map((tx) => (
            <li
              key={tx.id}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-zinc-900">
                  {productTypeLabel(tx.productType, productTypes)} ·{" "}
                  {tx.balanceSourceName}
                </p>
                <p className="text-xs text-zinc-500">
                  {tx.direction === "in" ? "Uang masuk" : "Uang keluar"}
                  {tx.note ? ` — ${tx.note}` : ""}
                </p>
              </div>
              <p
                className={
                  tx.direction === "in"
                    ? "font-semibold text-emerald-700"
                    : "font-semibold text-amber-800"
                }
              >
                {tx.direction === "in" ? "+" : "-"}
                {formatRupiah(tx.amount)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function InputEmptyInForm() {
  return (
    <div className="mt-4">
      <EmptyState title={t.emptySourcesTitle}>{t.emptySourcesBody}</EmptyState>
    </div>
  );
}