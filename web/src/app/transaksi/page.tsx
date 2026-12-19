"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminCorrectionModals } from "@/components/AdminCorrectionModals";
import { AuthGate } from "@/components/AuthGate";
import { useFlash } from "@/components/flash/FlashProvider";
import { AppPage } from "@/components/layout/AppPage";
import { OperatorCorrectionRequestModal } from "@/components/OperatorCorrectionRequestModal";
import { useRealtime } from "@/components/realtime/RealtimeProvider";
import { TransactionDetailModal } from "@/components/TransactionDetailModal";
import { Button } from "@/components/ui/Button";
import { Field, inputClassName, selectClassName } from "@/components/ui/qora-field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable, TableSection } from "@/components/ui/TableSection";
import {
  formatRupiah,
  getBalanceSources,
  getMe,
  getProductTypes,
  getTransactionGroup,
  getTransactionSaleContext,
  getTransactionsPaged,
  productTypeLabel,
} from "@/lib/api";
import { copy } from "@/lib/copy";
import {
  tableRow,
  tableTd,
  tableTh,
  tableThead,
} from "@/lib/tableClasses";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import {
  canVoidTransaction,
  refundAnchorForGroup,
  relatedGroupRows,
} from "@/lib/transactionCorrection";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import type {
  BalanceSource,
  PaginatedTransactions,
  ProductType,
  Transaction,
  TransactionSaleContext,
  User,
} from "@/lib/types";
import { transactionMayHaveSaleContext } from "@/lib/transactionSaleContext";
import { useAsyncMount } from "@/lib/useAsyncMount";

const LIMIT_PRESETS = [10, 20, 50, 100, 200] as const;

function buildPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

function TransaksiContent() {
  const flash = useFlash();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { connected, subscribeTransactions } = useRealtime();
  const tp = copy.transactionsPage;

  const [user, setUser] = useState<User | null>(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [balanceSources, setBalanceSources] = useState<BalanceSource[]>([]);
  const [paged, setPaged] = useState<PaginatedTransactions>({
    transactions: [],
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [customMode, setCustomMode] = useState(false);
  const [customLimitInput, setCustomLimitInput] = useState("20");
  const [loading, setLoading] = useState(true);
  const searchMountedRef = useRef(false);

  const [detailTarget, setDetailTarget] = useState<Transaction | null>(null);
  const [fetchedGroup, setFetchedGroup] = useState<{
    txId: string;
    rows: Transaction[];
  } | null>(null);
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [saleContext, setSaleContext] = useState<TransactionSaleContext | null>(
    null,
  );
  const [refundTarget, setRefundTarget] = useState<Transaction | null>(null);
  const [requestTarget, setRequestTarget] = useState<{
    tx: Transaction;
    type: "void" | "refund";
  } | null>(null);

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

  const loadPage = useCallback(
    async (
      params: {
        from: string;
        to: string;
        q: string;
        page: number;
        limit: number;
      },
      isActive: () => boolean = () => true,
      opts?: { silent?: boolean },
    ) => {
      if (!opts?.silent) setLoading(true);
      try {
        const res = await getTransactionsPaged({
          from: params.from || undefined,
          to: params.to || undefined,
          q: params.q.trim() || undefined,
          page: params.page,
          limit: params.limit,
        });
        if (!isActive()) return;
        setPaged(res);
        setPage(res.page);
      } catch (err) {
        if (isActive() && !opts?.silent) {
          flash.showError(
            err instanceof Error ? err.message : "Gagal memuat transaksi",
          );
        }
      } finally {
        if (isActive() && !opts?.silent) setLoading(false);
      }
    },
    [flash],
  );

  useEffect(() => {
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    if (search === appliedSearch) return;
    const timer = window.setTimeout(() => {
      setAppliedSearch(search);
      void loadPage({
        from: appliedFrom,
        to: appliedTo,
        q: search,
        page: 1,
        limit,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [appliedFrom, appliedSearch, appliedTo, limit, loadPage, search]);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeTransactions((ev) => {
      if (!active) return;
      if (user?.cabangId && ev.branchId && ev.branchId !== user.cabangId) {
        return;
      }
      void loadPage(
        {
          from: appliedFrom,
          to: appliedTo,
          q: appliedSearch,
          page,
          limit,
        },
        () => active,
        { silent: true },
      );
      if (detailTarget) {
        void loadSaleContextFor(detailTarget);
        void getTransactionGroup(detailTarget.id)
          .then((groupRows) => {
            if (!active) return;
            const updated = groupRows.find((g) => g.id === detailTarget.id);
            if (updated) setDetailTarget(updated);
            setFetchedGroup({ txId: detailTarget.id, rows: groupRows });
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [
    appliedFrom,
    appliedSearch,
    appliedTo,
    detailTarget,
    limit,
    loadPage,
    loadSaleContextFor,
    page,
    subscribeTransactions,
    user?.cabangId,
  ]);

  const openDetail = useCallback(async (tx: Transaction) => {
    setDetailTarget(tx);
    void loadSaleContextFor(tx);
    if (!tx.saleGroupId) {
      setFetchedGroup(null);
      return;
    }
    try {
      const groupRows = await getTransactionGroup(tx.id);
      setFetchedGroup({ txId: tx.id, rows: groupRows });
    } catch {
      setFetchedGroup(null);
    }
  }, [loadSaleContextFor]);

  const openTransactionById = useCallback(
    async (txIdParam: string) => {
      try {
        const groupRows = await getTransactionGroup(txIdParam);
        const target =
          groupRows.find((g) => g.id === txIdParam) ?? groupRows[0];
        if (target) {
          setDetailTarget(target);
          setFetchedGroup({ txId: target.id, rows: groupRows });
          void loadSaleContextFor(target);
        }
      } catch {
        // Transaksi tidak ditemukan di cabang aktif — abaikan secara halus.
      }
    },
    [loadSaleContextFor],
  );

  const txIdFromUrl = searchParams.get("txId");

  useEffect(() => {
    if (!txIdFromUrl) return;
    void openTransactionById(txIdFromUrl);
  }, [txIdFromUrl, openTransactionById]);

  useAsyncMount(
    async (isActive) => {
      try {
        const [me, types, sources, res] = await Promise.all([
          getMe(),
          getProductTypes(),
          getBalanceSources(),
          getTransactionsPaged({ page: 1, limit: 20 }),
        ]);
        if (!isActive()) return;
        setUser(me);
        setProductTypes(types);
        setBalanceSources(sources);
        setPaged(res);
        setPage(res.page);
      } catch (err) {
        if (isActive()) {
          flash.showError(
            err instanceof Error ? err.message : "Gagal memuat transaksi",
          );
        }
      } finally {
        if (isActive()) setLoading(false);
      }
    },
    [flash],
  );

  function closeDetailModal() {
    setDetailTarget(null);
    setSaleContext(null);
    if (searchParams.get("txId")) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("txId");
      const q = params.toString();
      router.replace(q ? `/transaksi?${q}` : "/transaksi");
    }
  }

  const refreshCurrent = useCallback(async () => {
    await loadPage({
      from: appliedFrom,
      to: appliedTo,
      q: appliedSearch,
      page,
      limit,
    });
  }, [appliedFrom, appliedSearch, appliedTo, limit, loadPage, page]);

  function onFilterSubmit(e: FormEvent) {
    e.preventDefault();
    setAppliedFrom(from);
    setAppliedTo(to);
    setAppliedSearch(search);
    void loadPage({ from, to, q: search, page: 1, limit });
  }

  function onResetFilter() {
    setFrom("");
    setTo("");
    setSearch("");
    setAppliedFrom("");
    setAppliedTo("");
    setAppliedSearch("");
    void loadPage({ from: "", to: "", q: "", page: 1, limit });
  }

  function onPresetLimitChange(value: string) {
    if (value === "custom") {
      setCustomMode(true);
      setCustomLimitInput(String(limit));
      return;
    }
    const next = Number(value);
    if (!Number.isFinite(next) || next < 1 || next > 200) return;
    setCustomMode(false);
    setLimit(next);
    setCustomLimitInput(String(next));
    void loadPage({
      from: appliedFrom,
      to: appliedTo,
      q: appliedSearch,
      page: 1,
      limit: next,
    });
  }

  function onApplyCustomLimit() {
    const parsed = Math.trunc(Number(customLimitInput));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 200) {
      flash.showError("Batas data per halaman harus antara 1 sampai 200");
      return;
    }
    setLimit(parsed);
    setCustomLimitInput(String(parsed));
    void loadPage({
      from: appliedFrom,
      to: appliedTo,
      q: appliedSearch,
      page: 1,
      limit: parsed,
    });
  }

  function goToPage(nextPage: number) {
    if (nextPage < 1 || nextPage > paged.totalPages || nextPage === page) {
      return;
    }
    void loadPage({
      from: appliedFrom,
      to: appliedTo,
      q: appliedSearch,
      page: nextPage,
      limit,
    });
  }

  const detailGroup = useMemo(() => {
    if (!detailTarget) return [];
    if (fetchedGroup && fetchedGroup.txId === detailTarget.id) {
      return fetchedGroup.rows;
    }
    return relatedGroupRows(paged.transactions, detailTarget);
  }, [detailTarget, fetchedGroup, paged.transactions]);

  const detailCanVoid =
    detailTarget !== null && canVoidTransaction(detailTarget);
  const detailRefundAnchor =
    detailTarget !== null
      ? refundAnchorForGroup(detailTarget, detailGroup)
      : null;

  const isAdmin = user?.role === "admin";
  const startIndex = paged.total === 0 ? 0 : (paged.page - 1) * paged.limit + 1;
  const endIndex = Math.min(paged.total, paged.page * paged.limit);
  const pageNumbers = useMemo(
    () => buildPageNumbers(paged.page, paged.totalPages),
    [paged.page, paged.totalPages],
  );

  function startVoidFromDetail() {
    if (!detailTarget) return;
    setVoidTarget(detailTarget);
    setDetailTarget(null);
  }

  function startRefundFromDetail() {
    if (!detailRefundAnchor) return;
    setRefundTarget(detailRefundAnchor);
    setDetailTarget(null);
  }

  function startRequestFromDetail(type: "void" | "refund") {
    const target = type === "refund" ? detailRefundAnchor : detailTarget;
    if (!target) return;
    setRequestTarget({ tx: target, type });
    setDetailTarget(null);
  }

  return (
    <AppPage width="wide">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title={tp.pageTitle} subtitle={tp.pageSubtitle} />
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted"
          title={
            connected
              ? "Terhubung ke pembaruan transaksi real-time"
              : "Menghubungkan ke pembaruan real-time…"
          }
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-emerald-500" : "bg-amber-500"
            }`}
            aria-hidden
          />
          {connected ? "Live" : "Menghubungkan…"}
        </span>
      </div>

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={onFilterSubmit}
      >
        <div className="w-full sm:w-auto sm:min-w-[16rem] sm:flex-1">
          <Field label="Cari transaksi" htmlFor="trx-search">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari ID TRX, sumber, jenis, catatan, menu…"
              aria-label="Cari transaksi"
            />
          </Field>
        </div>
        <Field label="Dari tanggal" htmlFor="trx-from">
          <input
            id="trx-from"
            type="date"
            className={inputClassName()}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Sampai tanggal" htmlFor="trx-to">
          <input
            id="trx-to"
            type="date"
            className={inputClassName()}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={loading} loadingLabel="Memuat…">
          Tampilkan
        </Button>
        {(from || to || search || appliedFrom || appliedTo || appliedSearch) && (
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onResetFilter}
          >
            Reset
          </Button>
        )}
        <div className="flex flex-wrap items-end gap-2 sm:ml-auto">
          <Field label={tp.limitLabel} htmlFor="trx-limit">
            <select
              id="trx-limit"
              className={selectClassName()}
              value={
                customMode ||
                !LIMIT_PRESETS.includes(
                  limit as (typeof LIMIT_PRESETS)[number],
                )
                  ? "custom"
                  : String(limit)
              }
              onChange={(e) => onPresetLimitChange(e.target.value)}
            >
              {LIMIT_PRESETS.map((n) => (
                <option key={n} value={String(n)}>
                  {n} data
                </option>
              ))}
              <option value="custom">Kustom…</option>
            </select>
          </Field>
          {(customMode ||
            !LIMIT_PRESETS.includes(
              limit as (typeof LIMIT_PRESETS)[number],
            )) && (
            <div className="flex items-end gap-2">
              <Field label={tp.customLimitLabel} htmlFor="trx-custom-limit">
                <input
                  id="trx-custom-limit"
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  className={`${inputClassName()} w-28`}
                  value={customLimitInput}
                  onChange={(e) => setCustomLimitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onApplyCustomLimit();
                    }
                  }}
                />
              </Field>
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={onApplyCustomLimit}
              >
                Terapkan
              </Button>
            </div>
          )}
        </div>
      </form>

      <TableSection title="Riwayat transaksi">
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
            {paged.transactions.length === 0 && (
              <tr className={tableRow}>
                <td
                  colSpan={9}
                  className={`${tableTd} py-8 text-center text-muted`}
                >
                  {loading
                    ? "Memuat transaksi…"
                    : "Belum ada transaksi pada filter ini."}
                </td>
              </tr>
            )}
            {paged.transactions.map((t) => {
              const groupCount = t.groupCount ?? 1;
              const isSplit =
                groupCount > 1 && (t.groupSources?.includes("→") ?? false);
              const displayAmount =
                t.groupTotalAmount ?? transactionBalanceTotal(t);
              return (
                <tr key={t.id} className={tableRow}>
                  <td className={`${tableTd} whitespace-nowrap`}>
                    {new Date(t.createdAt).toLocaleString("id-ID")}
                  </td>
                  <td
                    className={`${tableTd} font-mono text-xs whitespace-nowrap`}
                  >
                    <span>{formatTransactionLabelFromTx(t)}</span>
                    {groupCount > 1 && (
                      <span className="ml-1.5 rounded bg-hover px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted">
                        {groupCount} baris
                      </span>
                    )}
                  </td>
                  <td className={tableTd}>
                    {t.groupSources || t.balanceSourceName}
                  </td>
                  <td className={tableTd}>
                    {productTypeLabel(t.productType, productTypes)}
                  </td>
                  <td className={tableTd}>
                    {t.direction === "in" ? "Masuk" : "Keluar"}
                    {isSplit && (
                      <span className="ml-1.5 rounded bg-hover px-1.5 py-0.5 text-[10px] font-medium text-muted">
                        Split
                      </span>
                    )}
                  </td>
                  <td className={tableTd}>{formatRupiah(displayAmount)}</td>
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
                      aria-label={`Detail transaksi ${formatTransactionLabelFromTx(t)}`}
                      onClick={() => void openDetail(t)}
                    >
                      Detail
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      </TableSection>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          {paged.total === 0
            ? "0 transaksi"
            : `Menampilkan ${startIndex}–${endIndex} dari ${paged.total} transaksi`}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={loading || paged.page <= 1}
            onClick={() => goToPage(paged.page - 1)}
          >
            Sebelumnya
          </Button>
          {pageNumbers.map((p, idx) =>
            p === "..." ? (
              <span key={`ellipsis-${idx}`} className="px-2 text-muted">
                …
              </span>
            ) : (
              <Button
                key={p}
                type="button"
                variant={p === paged.page ? "primary" : "secondary"}
                size="sm"
                disabled={loading}
                onClick={() => goToPage(p)}
              >
                {p}
              </Button>
            ),
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={loading || paged.page >= paged.totalPages}
            onClick={() => goToPage(paged.page + 1)}
          >
            Berikutnya
          </Button>
        </div>
      </div>

      <TransactionDetailModal
        transaction={detailTarget}
        group={detailGroup}
        productTypes={productTypes}
        saleContext={saleContext}
        onClose={closeDetailModal}
        footer={
          detailTarget && (detailCanVoid || detailRefundAnchor) ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              {isAdmin ? (
                <>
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
                </>
              ) : (
                <>
                  {detailCanVoid && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1 border-amber-200 text-amber-900 dark:border-amber-700 dark:text-amber-200"
                      onClick={() => startRequestFromDetail("void")}
                    >
                      {tp.requestVoidButton}
                    </Button>
                  )}
                  {detailRefundAnchor && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => startRequestFromDetail("refund")}
                    >
                      {tp.requestRefundButton}
                    </Button>
                  )}
                </>
              )}
            </div>
          ) : undefined
        }
      />

      {isAdmin && (
        <AdminCorrectionModals
          voidTarget={voidTarget}
          onCloseVoid={() => setVoidTarget(null)}
          refundTarget={refundTarget}
          onCloseRefund={() => setRefundTarget(null)}
          productTypes={productTypes}
          balanceSources={balanceSources}
          onSuccess={refreshCurrent}
        />
      )}

      {!isAdmin && (
        <OperatorCorrectionRequestModal
          target={requestTarget?.tx ?? null}
          requestType={requestTarget?.type ?? null}
          productTypes={productTypes}
          onClose={() => setRequestTarget(null)}
          onSuccess={refreshCurrent}
        />
      )}
    </AppPage>
  );
}

function TransaksiPageInner() {
  return (
    <AuthGate>
      <TransaksiContent />
    </AuthGate>
  );
}

export default function TransaksiPage() {
  return (
    <Suspense
      fallback={
        <p className="py-12 text-center text-gray-500 dark:text-gray-400">
          Memuat transaksi…
        </p>
      }
    >
      <TransaksiPageInner />
    </Suspense>
  );
}
