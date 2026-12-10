"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/FormModal";
import { copy } from "@/lib/copy";
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import {
  formatRupiah,
  getAdminBalanceSources,
  getAdminDailyReport,
  getAdminReportSummary,
  getAdminReportTransactions,
  getMe,
  getProductTypes,
  productTypeLabel,
  refundAdminTransaction,
  voidAdminTransaction,
} from "@/lib/api";
import type {
  BalanceSourceAdmin,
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

const NON_CORRECTABLE_TYPES = new Set([
  "koreksi_batal",
  "koreksi_refund",
  "penyesuaian_saldo",
  "saldo_awal",
  "pinjaman_antar_cabang",
]);

function canVoidTransaction(t: Transaction): boolean {
  return (t.status ?? "active") === "active" && !NON_CORRECTABLE_TYPES.has(t.productType);
}

function canRefundTransaction(t: Transaction): boolean {
  return canVoidTransaction(t) && t.direction === "in";
}

function AdminLaporanContent() {
  const flash = useFlash();
  const router = useRouter();
  const { from: fromDefault, to: toDefault } = defaultRange();
  const [from, setFrom] = useState(fromDefault);
  const [to, setTo] = useState(toDefault);
  const [summary, setSummary] = useState<ReportSummaryDay[]>([]);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [today, setToday] = useState<DailyReport | null>(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [balanceSources, setBalanceSources] = useState<BalanceSourceAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidSubmitting, setVoidSubmitting] = useState(false);
  const [refundTarget, setRefundTarget] = useState<Transaction | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundSourceId, setRefundSourceId] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const me = await getMe();
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const [s, t, r, p, sources] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(),
        getProductTypes(),
        getAdminBalanceSources(),
      ]);
      setSummary(s);
      setRows(t);
      setToday(r);
      setProductTypes(p);
      setBalanceSources(sources);
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal memuat laporan");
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
      const [s, t, r, p, sources] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(),
        getProductTypes(),
        getAdminBalanceSources(),
      ]);
      if (!isActive()) return;
      setSummary(s);
      setRows(t);
      setToday(r);
      setProductTypes(p);
      setBalanceSources(sources);
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat laporan");
      }
    }
  }, [from, to, router]);

  const a = copy.admin;

  async function submitVoid(e: React.FormEvent) {
    e.preventDefault();
    if (!voidTarget) return;
    setVoidSubmitting(true);
    try {
      await voidAdminTransaction(voidTarget.id, voidReason.trim());
      flash.showSuccess("Transaksi dibatalkan");
      setVoidTarget(null);
      setVoidReason("");
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal membatalkan");
    } finally {
      setVoidSubmitting(false);
    }
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundSubmitting(true);
    try {
      await refundAdminTransaction(refundTarget.id, {
        amount: refundAmount.trim(),
        balanceSourceId: refundSourceId || refundTarget.balanceSourceId,
        note: refundNote.trim() || undefined,
      });
      flash.showSuccess("Refund tercatat");
      setRefundTarget(null);
      setRefundAmount("");
      setRefundSourceId("");
      setRefundNote("");
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal refund");
    } finally {
      setRefundSubmitting(false);
    }
  }

  function openRefund(t: Transaction) {
    setRefundTarget(t);
    setRefundAmount(t.amount);
    setRefundSourceId(t.balanceSourceId);
    setRefundNote("");
  }

  return (
    <PageContainer width="wide">
      <PageHeader
        title="Laporan"
        subtitle={`${a.laporanSubtitle} (tanpa penyesuaian saldo manual). ${a.laporanVoidHint}`}
      />

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <Field label="Dari tanggal" htmlFor="lap-from" hint={a.laporanFromHint}>
          <input
            id="lap-from"
            type="date"
            className={inputClassName()}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Sampai tanggal" htmlFor="lap-to" hint="Akhir rentang (inklusif).">
          <input
            id="lap-to"
            type="date"
            className={inputClassName()}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={loading} loadingLabel="Memuat…">
          Tampilkan
        </Button>
      </form>

      {today && (
        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Hari ini ({today.date})</h2>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-zinc-500">Uang masuk</dt>
              <dd className="font-medium text-success">
                {formatRupiah(today.totalIn)}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Uang keluar</dt>
              <dd className="font-medium">{formatRupiah(today.totalOut)}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Komisi / untung</dt>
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
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Catatan</th>
              <th className="px-4 py-2">Aksi</th>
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
                <td className="px-4 py-2">
                  {(t.status ?? "active") === "voided" ? (
                    <span className="text-zinc-500">Dibatalkan</span>
                  ) : (
                    "Aktif"
                  )}
                </td>
                <td className="px-4 py-2 max-w-xs truncate">{t.note}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {canVoidTransaction(t) && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="mr-1 text-xs"
                      onClick={() => {
                        setVoidTarget(t);
                        setVoidReason("");
                      }}
                    >
                      Batalkan
                    </Button>
                  )}
                  {canRefundTransaction(t) && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="text-xs"
                      onClick={() => openRefund(t)}
                    >
                      Refund
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <FormModal
        open={voidTarget !== null}
        title="Batalkan transaksi"
        description={a.laporanVoidHint}
        onClose={() => setVoidTarget(null)}
        onSubmit={submitVoid}
        submitLabel="Batalkan transaksi"
        submitting={voidSubmitting}
      >
        {voidTarget && (
          <p className="mb-3 text-sm text-zinc-600">
            {productTypeLabel(voidTarget.productType, productTypes)} —{" "}
            {formatRupiah(voidTarget.amount)} ({voidTarget.direction === "in" ? "masuk" : "keluar"})
          </p>
        )}
        <Field label="Alasan" htmlFor="void-reason" hint={a.laporanVoidReasonHint}>
          <textarea
            id="void-reason"
            className={inputClassName()}
            rows={3}
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            required
          />
        </Field>
      </FormModal>

      <FormModal
        open={refundTarget !== null}
        title="Refund ke pelanggan"
        description={a.laporanRefundHint}
        onClose={() => setRefundTarget(null)}
        onSubmit={submitRefund}
        submitLabel="Catat refund"
        submitting={refundSubmitting}
      >
        <Field label="Nominal (Rp)" htmlFor="refund-amount">
          <input
            id="refund-amount"
            type="text"
            inputMode="numeric"
            className={inputClassName()}
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            required
          />
        </Field>
        <Field label="Potong dari akun" htmlFor="refund-source">
          <select
            id="refund-source"
            className={inputClassName()}
            value={refundSourceId}
            onChange={(e) => setRefundSourceId(e.target.value)}
          >
            {balanceSources.map((s) => (
              <option key={s.id} value={s.id}>
                {balanceSourceOptionLabel(s)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Catatan" htmlFor="refund-note" hint="Opsional">
          <input
            id="refund-note"
            className={inputClassName()}
            value={refundNote}
            onChange={(e) => setRefundNote(e.target.value)}
          />
        </Field>
      </FormModal>
    </PageContainer>
  );
}

export default function AdminLaporanPage() {
  return (
    <AuthGate>
      <AdminLaporanContent />
    </AuthGate>
  );
}