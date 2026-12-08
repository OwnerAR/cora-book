"use client";

import { useCallback, useState } from "react";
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

  const applyDashboard = useCallback(
    async (isActive: () => boolean) => {
      const [s, b, t, p] = await Promise.all([
        getBalanceSources(),
        getBalances(),
        getTransactions(),
        getProductTypes(),
      ]);
      if (!isActive()) return;
      setSources(s);
      setBalances(b);
      setTransactions(t);
      setProductTypes(p);
      setBalanceSourceId((prev) => prev || s[0]?.id || "");
    },
    [],
  );

  useAsyncMount(async (isActive) => {
    try {
      await applyDashboard(isActive);
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat data");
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
      setError(e instanceof Error ? e.message : "Gagal memuat data");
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
      <header>
        <h1 className="text-2xl font-bold text-zinc-900">Qora Book</h1>
        <p className="text-sm text-zinc-600">
          Pembukuan konter — cepat dan tanpa ribet
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
          <p className="mt-1 text-xs text-red-700">
            Pastikan Anda sudah masuk dan API berjalan di{" "}
            {process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"}
          </p>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">
          Sisa saldo per sumber
        </h2>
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
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-800">Catat transaksi</h2>
        <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600">Sumber saldo</span>
            <select
              className="rounded-lg border border-zinc-300 px-3 py-2"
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
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600">Arah</span>
              <select
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={direction}
                onChange={(e) =>
                  setDirection(e.target.value as "in" | "out")
                }
              >
                <option value="in">Uang masuk</option>
                <option value="out">Uang keluar</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600">Jenis</span>
              <select
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
              >
                {productTypes.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600">Nominal (Rp)</span>
              <input
                type="number"
                min="1"
                step="1"
                required
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600">Biaya admin (Rp)</span>
              <input
                type="number"
                min="0"
                step="1"
                className="rounded-lg border border-zinc-300 px-3 py-2"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600">ID transaksi app (opsional)</span>
            <input
              className="rounded-lg border border-zinc-300 px-3 py-2"
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
              placeholder="Payzone / PPOB"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600">Catatan</span>
            <input
              className="rounded-lg border border-zinc-300 px-3 py-2"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
          >
            {submitting ? "Menyimpan…" : "Simpan"}
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">
          Transaksi terakhir
        </h2>
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {transactions.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-zinc-500">
              Belum ada transaksi
            </li>
          )}
          {transactions.map((t) => (
            <li
              key={t.id}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-zinc-900">
                  {productTypeLabel(t.productType, productTypes)} ·{" "}
                  {t.balanceSourceName}
                </p>
                <p className="text-xs text-zinc-500">
                  {t.direction === "in" ? "Uang masuk" : "Uang keluar"}
                  {t.note ? ` — ${t.note}` : ""}
                </p>
              </div>
              <p
                className={
                  t.direction === "in"
                    ? "font-semibold text-emerald-700"
                    : "font-semibold text-amber-800"
                }
              >
                {t.direction === "in" ? "+" : "-"}
                {formatRupiah(t.amount)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}