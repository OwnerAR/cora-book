"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { AdminCorrectionModals } from "@/components/AdminCorrectionModals";
import { TransactionDetailModal } from "@/components/TransactionDetailModal";
import { IconSettings } from "@/components/NavIcons";
import { DataTable, TableSection } from "@/components/ui/TableSection";
import { copy } from "@/lib/copy";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import {
  canVoidTransaction,
  refundAnchorForGroup,
  relatedGroupRows,
} from "@/lib/transactionCorrection";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import {
  summaryCard,
  tableRow,
  tableTd,
  tableTh,
  tableThead,
} from "@/lib/tableClasses";
import {
  formatRupiah,
  getAdminBalanceSources,
  getAdminDailyReport,
  getGeneralSettings,
  getAdminReportSummary,
  getAdminReportSummaryByBranch,
  getAdminReportTransactions,
  getAdminProfitLossReport,
  getMe,
  getProductTypes,
  getTransactionGroup,
  getTransactionSaleContext,
  productTypeLabel,
} from "@/lib/api";
import type {
  BalanceSourceAdmin,
  DailyReport,
  ProductType,
  ProfitLossReport,
  ReportSummaryBranch,
  ReportSummaryDay,
  Transaction,
  TransactionSaleContext,
} from "@/lib/types";
import { transactionMayHaveSaleContext } from "@/lib/transactionSaleContext";
import { defaultReportRange, formatLocalDateInput } from "@/lib/localDate";

function AdminLaporanContent() {
  const flash = useFlash();
  const router = useRouter();
  const { from: fromDefault, to: toDefault } = defaultReportRange();
  const [from, setFrom] = useState(fromDefault);
  const [to, setTo] = useState(toDefault);
  const [summary, setSummary] = useState<ReportSummaryDay[]>([]);
  const [branchSummary, setBranchSummary] = useState<ReportSummaryBranch[]>([]);
  const [activeCabangId, setActiveCabangId] = useState("");
  const [rows, setRows] = useState<Transaction[]>([]);
  const [today, setToday] = useState<DailyReport | null>(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [balanceSources, setBalanceSources] = useState<BalanceSourceAdmin[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Transaction | null>(null);
  const [fetchedGroup, setFetchedGroup] = useState<{
    txId: string;
    rows: Transaction[];
  } | null>(null);
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [refundTarget, setRefundTarget] = useState<Transaction | null>(null);
  const [reportTimezone, setReportTimezone] = useState("Asia/Jakarta");
  const [pl, setPl] = useState<ProfitLossReport | null>(null);
  const [saleContext, setSaleContext] = useState<TransactionSaleContext | null>(
    null,
  );

  const loadSaleContextFor = useCallback(async (t: Transaction) => {
    if (!transactionMayHaveSaleContext(t)) {
      setSaleContext(null);
      return;
    }
    try {
      setSaleContext(await getTransactionSaleContext(t.id));
    } catch {
      setSaleContext(null);
    }
  }, []);

  const openDetail = useCallback(async (t: Transaction) => {
    setDetailTarget(t);
    void loadSaleContextFor(t);
    if (!t.saleGroupId) {
      setFetchedGroup(null);
      return;
    }
    try {
      const groupRows = await getTransactionGroup(t.id);
      setFetchedGroup({ txId: t.id, rows: groupRows });
    } catch {
      setFetchedGroup(null);
    }
  }, [loadSaleContextFor]);

  async function load() {
    setLoading(true);
    try {
      const me = await getMe();
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const todayKey = formatLocalDateInput();
      setActiveCabangId(me.cabangId);
      const [s, byBranch, t, r, p, sources, general, pl] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportSummaryByBranch(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(todayKey),
        getProductTypes(),
        getAdminBalanceSources(),
        getGeneralSettings(),
        getAdminProfitLossReport(from, to),
      ]);
      setSummary(s);
      setBranchSummary(byBranch);
      setRows(t);
      setToday(r);
      setProductTypes(p);
      setBalanceSources(sources);
      setReportTimezone(general.reportTimezone || "Asia/Jakarta");
      setPl(pl);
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
      const todayKey = formatLocalDateInput();
      setActiveCabangId(me.cabangId);
      const [s, byBranch, t, r, p, sources, general, pl] = await Promise.all([
        getAdminReportSummary(from, to),
        getAdminReportSummaryByBranch(from, to),
        getAdminReportTransactions(from, to),
        getAdminDailyReport(todayKey),
        getProductTypes(),
        getAdminBalanceSources(),
        getGeneralSettings(),
        getAdminProfitLossReport(from, to),
      ]);
      if (!isActive()) return;
      setSummary(s);
      setBranchSummary(byBranch);
      setRows(t);
      setToday(r);
      setProductTypes(p);
      setBalanceSources(sources);
      setReportTimezone(general.reportTimezone || "Asia/Jakarta");
      setPl(pl);
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat laporan");
      }
    }
  }, [from, to, router]);

  const a = copy.admin;
  const branchTotals = useMemo(() => {
    return branchSummary.reduce(
      (acc, b) => ({
        totalIn: acc.totalIn + (parseFloat(b.totalIn) || 0),
        totalOut: acc.totalOut + (parseFloat(b.totalOut) || 0),
        totalFee: acc.totalFee + (parseFloat(b.totalFee) || 0),
        transactionCount: acc.transactionCount + b.transactionCount,
      }),
      { totalIn: 0, totalOut: 0, totalFee: 0, transactionCount: 0 },
    );
  }, [branchSummary]);
  const todayKey = formatLocalDateInput();
  const todayDisplay = useMemo(() => {
    if (!today) return null;
    const row = summary.find((d) => d.date === today.date);
    if (row && row.date === todayKey) {
      return {
        ...today,
        totalIn: row.totalIn,
        totalOut: row.totalOut,
        totalFee: row.totalFee,
        transactionCount: row.transactionCount,
      };
    }
    return today;
  }, [summary, today, todayKey]);

  const detailGroup = useMemo(() => {
    if (!detailTarget) return [];
    if (fetchedGroup && fetchedGroup.txId === detailTarget.id) {
      return fetchedGroup.rows;
    }
    return relatedGroupRows(rows, detailTarget);
  }, [detailTarget, fetchedGroup, rows]);

  function startVoidFromDetail() {
    if (!detailTarget) return;
    setVoidTarget(detailTarget);
    setDetailTarget(null);
  }

  function startRefundFromDetail() {
    if (!detailTarget) return;
    const anchor = refundAnchorForGroup(detailTarget, detailGroup);
    if (!anchor) return;
    setRefundTarget(anchor);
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
        subtitle={`${a.laporanSubtitle} Zona waktu: ${reportTimezone}. ${a.laporanTimezoneHint}`}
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

      <TableSection title={a.laporanBranchSummaryTitle}>
        <p className="border-b border-border px-4 py-2 text-xs text-muted">
          {a.laporanBranchSummaryHint}
        </p>
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableTh}>Cabang</th>
              <th className={tableTh}>Masuk</th>
              <th className={tableTh}>Keluar</th>
              <th className={tableTh}>{a.laporanProfitColumn}</th>
              <th className={tableTh}>Total transaksi</th>
            </tr>
          </thead>
          <tbody>
            {branchSummary.length === 0 && !loading && (
              <tr className={tableRow}>
                <td colSpan={5} className={`${tableTd} py-6 text-center text-muted`}>
                  Belum ada data cabang.
                </td>
              </tr>
            )}
            {branchSummary.map((b) => (
              <tr
                key={b.branchId}
                className={
                  b.branchId === activeCabangId
                    ? `${tableRow} bg-hover/60`
                    : tableRow
                }
              >
                <td className={tableTd}>
                  {b.branchName}
                  {b.branchId === activeCabangId && (
                    <span className="ml-1.5 text-xs text-muted">(aktif)</span>
                  )}
                </td>
                <td className={tableTd}>{formatRupiah(b.totalIn)}</td>
                <td className={tableTd}>{formatRupiah(b.totalOut)}</td>
                <td className={tableTd}>{formatRupiah(b.totalFee)}</td>
                <td className={tableTd}>{b.transactionCount}</td>
              </tr>
            ))}
            {branchSummary.length > 1 && (
              <tr className={`${tableRow} border-t border-border font-semibold`}>
                <td className={tableTd}>Total</td>
                <td className={tableTd}>{formatRupiah(branchTotals.totalIn)}</td>
                <td className={tableTd}>{formatRupiah(branchTotals.totalOut)}</td>
                <td className={tableTd}>{formatRupiah(branchTotals.totalFee)}</td>
                <td className={tableTd}>{branchTotals.transactionCount}</td>
              </tr>
            )}
          </tbody>
        </DataTable>
      </TableSection>

      {todayDisplay && (
        <section className={summaryCard}>
          <h2 className="text-sm font-semibold text-foreground">
            Hari ini ({todayDisplay.date})
          </h2>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted" title={a.laporanTotalInHint}>
                Uang masuk (nominal)
              </dt>
              <dd className="font-medium text-success">
                {formatRupiah(todayDisplay.totalIn)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Uang keluar</dt>
              <dd className="font-medium">{formatRupiah(todayDisplay.totalOut)}</dd>
            </div>
            <div>
              <dt className="text-muted">{a.laporanProfitColumn}</dt>
              <dd>{formatRupiah(todayDisplay.totalFee)}</dd>
            </div>
            <div>
              <dt className="text-muted">Jumlah transaksi</dt>
              <dd>{todayDisplay.transactionCount}</dd>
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
              <th className={tableTh}>{a.laporanProfitColumn}</th>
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

      {pl && (
        <TableSection title="Laporan Laba Rugi">
          <div className="bg-card border border-border rounded-lg p-4 sm:p-6">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
              <div>
                <dt className="text-muted">Total Pendapatan</dt>
                <dd className="font-medium text-success">
                  {formatRupiah(pl.revenue)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Harga Pokok Penjualan</dt>
                <dd className="font-medium text-danger">
                  {formatRupiah(pl.cogs)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Laba Kotor</dt>
                <dd className="font-medium">
                  {formatRupiah(pl.grossProfit)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Biaya Operasional</dt>
                <dd className="font-medium text-muted">
                  {formatRupiah(pl.operatingExpense)}
                </dd>
              </div>
              <div className="col-span-2 border-t border-border pt-2">
                <dt className="text-muted font-semibold">Laba Bersih</dt>
                <dd className={`font-bold ${
                  parseFloat(pl.netProfit) >= 0 ? "text-success" : "text-danger"
                }`}>
                  {formatRupiah(pl.netProfit)}
                </dd>
              </div>
            </dl>

            {(pl.byProduct || []).length > 0 && (
              <table className="mt-4 w-full text-sm text-left border-collapse border border-border">
                <thead className="text-muted text-xs uppercase">
                  <tr>
                    <th className="border-b border-border px-4 py-2 text-left">
                      Produk
                    </th>
                    <th className="border-b border-border px-4 py-2 text-right">
                      Pendapatan
                    </th>
                    <th className="border-b border-border px-4 py-2 text-right">
                      HPP
                    </th>
                    <th className="border-b border-border px-4 py-2 text-right">
                      Laba Kotor
                    </th>
                    <th className="border-b border-border px-4 py-2 text-right">
                      Count
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pl.byProduct.map((p) => (
                    <tr key={p.productType} className="border-b border-border">
                      <td className="px-4 py-2">
                        {productTypeLabel(p.productType, productTypes)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatRupiah(p.revenue)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatRupiah(p.cogs)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatRupiah(p.grossProfit)}
                      </td>
                      <td className="px-4 py-2 text-right">{p.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </TableSection>
      )}

      <TableSection title="5 transaksi terakhir">
        <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-muted">
          <span>Menampilkan maksimal 5 transaksi terbaru dalam rentang tanggal.</span>
          <Link
            href="/transaksi"
            className="font-medium text-brand hover:underline"
          >
            Lihat semua di menu Transaksi →
          </Link>
        </div>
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
                  {formatRupiah(transactionBalanceTotal(t))}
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
                    onClick={() => void openDetail(t)}
                  >
                    <IconSettings className="h-4 w-4 text-muted" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </TableSection>

      <TransactionDetailModal
        transaction={detailTarget}
        group={detailGroup}
        productTypes={productTypes}
        saleContext={saleContext}
        onClose={() => {
          setDetailTarget(null);
          setSaleContext(null);
        }}
        footer={
          detailTarget && (detailCanVoid || detailRefundAnchor) ? (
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
          ) : undefined
        }
      />

      <AdminCorrectionModals
        voidTarget={voidTarget}
        onCloseVoid={() => setVoidTarget(null)}
        refundTarget={refundTarget}
        onCloseRefund={() => setRefundTarget(null)}
        productTypes={productTypes}
        balanceSources={balanceSources}
        onSuccess={load}
      />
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