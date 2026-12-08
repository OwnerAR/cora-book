"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import {
  formatRupiah,
  getAdminDailyReport,
  getAdminReportSummary,
  getAdminReportTransactions,
  getMe,
  getProductTypes,
  productTypeLabel,
} from "@/lib/api";
import type {
  DailyReport,
  ProductType,
  ReportSummaryDay,
  Transaction,
} from "@/lib/types";

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 6);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { from: fmt(from), to: fmt(to) };
}

function AdminLaporanContent() {
  const router = useRouter();
  const { from: fromDefault, to: toDefault } = defaultRange();
  const [from, setFrom] = useState(fromDefault);
  const [to, setTo] = useState(toDefault);
  const [summary, setSummary] = useState<ReportSummaryDay[]>([]);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [today, setToday] = useState<DailyReport | null>(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const me = await getMe();
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const [s, t, r, p] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(),
        getProductTypes(),
      ]);
      setSummary(s);
      setRows(t);
      setToday(r);
      setProductTypes(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat laporan");
    } finally {
      setLoading(false);
    }
  }

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (!isActive()) return;
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const [s, t, r, p] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(),
        getProductTypes(),
      ]);
      if (!isActive()) return;
      setSummary(s);
      setRows(t);
      setToday(r);
      setProductTypes(p);
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat laporan");
      }
    }
  }, [from, to, router]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900">Laporan</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Hanya admin. Transaksi operasional (tanpa penyesuaian saldo di ringkasan).
      </p>

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label className="text-sm">
          Dari
          <input
            type="date"
            className="mt-1 block rounded-lg border px-3 py-2"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Sampai
          <input
            type="date"
            className="mt-1 block rounded-lg border px-3 py-2"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white"
          disabled={loading}
        >
          {loading ? "Memuat…" : "Tampilkan"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {today && (
        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Hari ini ({today.date})</h2>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-zinc-500">Uang masuk</dt>
              <dd className="font-medium text-emerald-700">
                {formatRupiah(today.totalIn)}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Uang keluar</dt>
              <dd className="font-medium">{formatRupiah(today.totalOut)}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Admin</dt>
              <dd>{formatRupiah(today.totalFee)}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Jumlah transaksi</dt>
              <dd>{today.transactionCount}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          Ringkasan per hari
        </h2>
        <table className="min-w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-4 py-2">Tanggal</th>
              <th className="px-4 py-2">Masuk</th>
              <th className="px-4 py-2">Keluar</th>
              <th className="px-4 py-2">Admin</th>
              <th className="px-4 py-2">Trx</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((d) => (
              <tr key={d.date} className="border-t">
                <td className="px-4 py-2">{d.date}</td>
                <td className="px-4 py-2">{formatRupiah(d.totalIn)}</td>
                <td className="px-4 py-2">{formatRupiah(d.totalOut)}</td>
                <td className="px-4 py-2">{formatRupiah(d.totalFee)}</td>
                <td className="px-4 py-2">{d.transactionCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          Daftar transaksi
        </h2>
        <table className="min-w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-4 py-2">Waktu</th>
              <th className="px-4 py-2">Sumber</th>
              <th className="px-4 py-2">Jenis</th>
              <th className="px-4 py-2">Arah</th>
              <th className="px-4 py-2">Nominal</th>
              <th className="px-4 py-2">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="px-4 py-2 whitespace-nowrap">
                  {new Date(t.createdAt).toLocaleString("id-ID")}
                </td>
                <td className="px-4 py-2">{t.balanceSourceName}</td>
                <td className="px-4 py-2">
                  {productTypeLabel(t.productType, productTypes)}
                </td>
                <td className="px-4 py-2">
                  {t.direction === "in" ? "Masuk" : "Keluar"}
                </td>
                <td className="px-4 py-2">{formatRupiah(t.amount)}</td>
                <td className="px-4 py-2 max-w-xs truncate">{t.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function AdminLaporanPage() {
  return (
    <AuthGate>
      <AdminLaporanContent />
    </AuthGate>
  );
}