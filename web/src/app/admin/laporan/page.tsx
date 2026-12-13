"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { FormModal } from "@/components/ui/FormModal";
import { Modal } from "@/components/ui/Modal";
import { IconSettings } from "@/components/NavIcons";
import { DataTable, TableSection } from "@/components/ui/TableSection";
import { copy } from "@/lib/copy";
import { transactionTotalAmount } from "@/lib/transactionAmount";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import {
  summaryCard,
  tableRow,
  tableTd,
  tableTh,
  tableThead,
} from "@/lib/tableClasses";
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
import { defaultReportRange, formatLocalDateInput } from "@/lib/localDate";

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

function formatBalanceImpact(t: Transaction): string {
  const total = transactionTotalAmount(t);
  const signed = t.direction === "in" ? total : -total;
  const prefix = signed >= 0 ? "+" : "−";
  return `${prefix}${formatRupiah(Math.abs(signed))}`;
}

function relatedGroupRows(rows: Transaction[], anchor: Transaction): Transaction[] {
  if (!anchor.saleGroupId) return [anchor];
  return rows
    .filter((r) => r.saleGroupId === anchor.saleGroupId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}

function refundAnchorForGroup(
  anchor: Transaction,
  group: Transaction[],
): Transaction | null {
  if (canRefundTransaction(anchor)) return anchor;
  return group.find((r) => canRefundTransaction(r)) ?? null;
}

function AdminLaporanContent() {
  const flash = useFlash();
  const router = useRouter();
  const { from: fromDefault, to: toDefault } = defaultReportRange();
  const [from, setFrom] = useState(fromDefault);
  const [to, setTo] = useState(toDefault);
  const [summary, setSummary] = useState<ReportSummaryDay[]>([]);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [today, setToday] = useState<DailyReport | null>(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [balanceSources, setBalanceSources] = useState<BalanceSourceAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Transaction | null>(null);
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
        getAdminDailyReport(formatLocalDateInput()),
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
        getAdminDailyReport(formatLocalDateInput()),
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

  const detailGroup = useMemo(
    () => (detailTarget ? relatedGroupRows(rows, detailTarget) : []),
    [detailTarget, rows],
  );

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

  function startVoidFromDetail() {
    if (!detailTarget) return;
    setVoidTarget(detailTarget);
    setVoidReason("");
    setDetailTarget(null);
  }

  function startRefundFromDetail() {
    if (!detailTarget) return;
    const anchor = refundAnchorForGroup(detailTarget, detailGroup);
    if (!anchor) return;
    setRefundTarget(anchor);
    setRefundAmount(String(transactionTotalAmount(anchor)));
    setRefundSourceId(anchor.balanceSourceId);
    setRefundNote("");
    setDetailTarget(null);
  }

  const detailCanVoid =
    detailTarget !== null && canVoidTransaction(detailTarget);
  const detailRefundAnchor =
    detailTarget !== null
      ? refundAnchorForGroup(detailTarget, detailGroup)
      : null;

  return (
    <AppPage width="wide">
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
        <section className={summaryCard}>
          <h2 className="text-sm font-semibold text-foreground">
            Hari ini ({today.date})
          </h2>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted" title={a.laporanTotalInHint}>
                Uang masuk (nominal)
              </dt>
              <dd className="font-medium text-success">
                {formatRupiah(today.totalIn)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Uang keluar</dt>
              <dd className="font-medium">{formatRupiah(today.totalOut)}</dd>
            </div>
            <div>
              <dt className="text-muted">Komisi / untung</dt>
              <dd>{formatRupiah(today.totalFee)}</dd>
            </div>
            <div>
              <dt className="text-muted">Jumlah transaksi</dt>
              <dd>{today.transactionCount}</dd>
            </div>
          </dl>
        </section>
      )}

      <TableSection title="Ringkasan per hari">
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableTh}>Tanggal</th>
              <th className={tableTh}>Masuk</th>
              <th className={tableTh}>Keluar</th>
              <th className={tableTh}>Admin</th>
              <th className={tableTh}>Trx</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((d) => (
              <tr key={d.date} className={tableRow}>
                <td className={tableTd}>{d.date}</td>
                <td className={tableTd}>{formatRupiah(d.totalIn)}</td>
                <td className={tableTd}>{formatRupiah(d.totalOut)}</td>
                <td className={tableTd}>{formatRupiah(d.totalFee)}</td>
                <td className={tableTd}>{d.transactionCount}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </TableSection>

      {rows.length >= 500 && (
        <p className="mt-6 text-sm text-amber-800 dark:text-amber-300">
          {a.laporanTransactionLimitHint}
        </p>
      )}

      <TableSection title="Daftar transaksi">
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableTh}>Waktu</th>
              <th className={tableTh}>ID transaksi</th>
              <th className={tableTh}>Sumber</th>
              <th className={tableTh}>Jenis</th>
              <th className={tableTh}>Arah</th>
              <th className={tableTh}>Jumlah transaksi</th>
              <th className={tableTh}>Status</th>
              <th className={tableTh}>Catatan</th>
              <th className={tableTh}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className={tableRow}>
                <td className={`${tableTd} whitespace-nowrap`}>
                  {new Date(t.createdAt).toLocaleString("id-ID")}
                </td>
                <td className={`${tableTd} font-mono text-xs whitespace-nowrap`}>
                  {formatTransactionLabelFromTx(t)}
                </td>
                <td className={tableTd}>{t.balanceSourceName}</td>
                <td className={tableTd}>
                  {productTypeLabel(t.productType, productTypes)}
                </td>
                <td className={tableTd}>
                  {t.direction === "in" ? "Masuk" : "Keluar"}
                </td>
                <td className={tableTd}>
                  {formatRupiah(transactionTotalAmount(t))}
                </td>
                <td className={tableTd}>
                  {(t.status ?? "active") === "voided" ? (
                    <span className="text-muted">Dibatalkan</span>
                  ) : (
                    "Aktif"
                  )}
                </td>
                <td className={`${tableTd} max-w-xs truncate`}>{t.note}</td>
                <td className={`${tableTd} whitespace-nowrap`}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Detail dan koreksi transaksi"
                    onClick={() => setDetailTarget(t)}
                  >
                    <IconSettings className="h-4 w-4 text-muted" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </TableSection>

      <Modal
        open={detailTarget !== null}
        title={a.laporanDetailTitle}
        description={
          detailGroup.length > 1 ? a.laporanGroupVoidHint : undefined
        }
        onClose={() => setDetailTarget(null)}
        footer={
          detailTarget && (
            <div className="flex flex-col gap-2 sm:flex-row">
              {detailCanVoid && (
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1 border-amber-200 text-amber-900 dark:border-amber-700 dark:text-amber-200"
                  onClick={startVoidFromDetail}
                >
                  Batalkan transaksi
                </Button>
              )}
              {detailRefundAnchor && (
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={startRefundFromDetail}
                >
                  Refund
                </Button>
              )}
            </div>
          )
        }
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <dl className="grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-muted">ID transaksi</dt>
                <dd className="font-mono font-medium">
                  {formatTransactionLabelFromTx(detailTarget)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Waktu</dt>
                <dd className="font-medium">
                  {new Date(detailTarget.createdAt).toLocaleString("id-ID")}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Status</dt>
                <dd>
                  {(detailTarget.status ?? "active") === "voided"
                    ? "Dibatalkan"
                    : "Aktif"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Sumber</dt>
                <dd>{detailTarget.balanceSourceName}</dd>
              </div>
              <div>
                <dt className="text-muted">Jenis</dt>
                <dd>
                  {productTypeLabel(detailTarget.productType, productTypes)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Arah</dt>
                <dd>{detailTarget.direction === "in" ? "Masuk" : "Keluar"}</dd>
              </div>
              <div>
                <dt className="text-muted">Nominal</dt>
                <dd>{formatRupiah(detailTarget.amount)}</dd>
              </div>
              <div>
                <dt className="text-muted">{a.laporanBalanceImpact}</dt>
                <dd className="font-medium">{formatBalanceImpact(detailTarget)}</dd>
              </div>
              {parseFloat(detailTarget.fee || "0") > 0 && (
                <div>
                  <dt className="text-muted">Komisi (baris)</dt>
                  <dd>{formatRupiah(detailTarget.fee)}</dd>
                </div>
              )}
              {detailTarget.externalRef && (
                <div className="sm:col-span-2">
                  <dt className="text-muted">ID PPOB / referensi eksternal</dt>
                  <dd>{detailTarget.externalRef}</dd>
                </div>
              )}
              {detailTarget.note && (
                <div className="sm:col-span-2">
                  <dt className="text-muted">Catatan</dt>
                  <dd>{detailTarget.note}</dd>
                </div>
              )}
            </dl>
            {detailGroup.length > 1 && (
              <div>
                <h3 className="mb-2 font-semibold text-foreground">
                  Baris dalam grup yang sama
                </h3>
                <ul className="space-y-2 rounded-lg border border-border bg-hover p-3">
                  {detailGroup.map((g) => (
                    <li
                      key={g.id}
                      className={
                        g.id === detailTarget.id
                          ? "font-medium text-foreground"
                          : "text-foreground"
                      }
                    >
                      <span className="font-mono text-xs">
                        {formatTransactionLabelFromTx(g)}
                      </span>
                      {" · "}
                      {g.balanceSourceName} ·{" "}
                      {g.direction === "in" ? "Masuk" : "Keluar"} ·{" "}
                      {formatBalanceImpact(g)} ·{" "}
                      {productTypeLabel(g.productType, productTypes)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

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
          <div className="mb-3 space-y-1 text-sm text-muted">
            <p>
              {productTypeLabel(voidTarget.productType, productTypes)} —{" "}
              {voidTarget.balanceSourceName}
            </p>
            <p>
              {a.laporanBalanceImpact}: {formatBalanceImpact(voidTarget)}
              {voidTarget.saleGroupId && (
                <span className="block text-xs text-amber-800 dark:text-amber-300">
                  {a.laporanGroupVoidHint}
                </span>
              )}
            </p>
          </div>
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
        {refundTarget && (
          <p className="mb-3 text-sm text-muted">
            Uang masuk: {formatRupiah(refundTarget.amount)} ·{" "}
            {a.laporanBalanceImpact}: {formatBalanceImpact(refundTarget)}
          </p>
        )}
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
    </AppPage>
  );
}

export default function AdminLaporanPage() {
  return (
    <AuthGate>
      <AdminLaporanContent />
    </AuthGate>
  );
}