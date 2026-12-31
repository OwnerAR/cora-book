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
import { QoraTransactionsLiveBadge } from "@/components/qora/transactions/QoraTransactionsToolbar";
import { QoraTransactionsPagination } from "@/components/qora/transactions/QoraTransactionsPagination";
import { QoraTransactionsShell } from "@/components/qora/transactions/QoraTransactionsShell";
import { QoraTransactionsTable } from "@/components/qora/transactions/QoraTransactionsTable";
import { QoraTransactionsToolbar } from "@/components/qora/transactions/QoraTransactionsToolbar";
import {
  getBalanceSources,
  getMe,
  getProductTypes,
  getTransactionGroup,
  getTransactionSaleContext,
  getTransactionsPaged,
} from "@/lib/api";
import { copy } from "@/lib/copy";
import {
  canVoidTransaction,
  refundAnchorForGroup,
  relatedGroupRows,
} from "@/lib/transactionCorrection";
import type {
  BalanceSource,
  PaginatedTransactions,
  ProductType,
  Transaction,
  TransactionSaleContext,
  User,
} from "@/lib/types";
import { transactionMayHaveSaleContext } from "@/lib/transactionSaleContext";
import { defaultReportRange, formatLocalDateInput } from "@/lib/localDate";
import { useAsyncMount } from "@/lib/useAsyncMount";

const LIMIT_PRESETS = [10, 20, 50, 100, 200] as const;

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

  const { from: fromDefault, to: toDefault } = defaultReportRange(0);
  const [from, setFrom] = useState(fromDefault);
  const [to, setTo] = useState(toDefault);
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
    if (
      nextPage < 1 ||
      nextPage > paged.totalPages ||
      nextPage === paged.page
    ) {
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
      <QoraTransactionsShell
        title={tp.pageTitle}
        subtitle={tp.pageSubtitle}
        liveBadge={<QoraTransactionsLiveBadge connected={connected} />}
      >
        <QoraTransactionsToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder={tp.searchPlaceholder}
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
          onSubmit={onFilterSubmit}
          onReset={onResetFilter}
          showReset={
            !!(from || to || search || appliedFrom || appliedTo || appliedSearch)
          }
          loading={loading}
          limitLabel={tp.limitLabel}
          customLimitLabel={tp.customLimitLabel}
          limit={limit}
          customMode={customMode}
          customLimitInput={customLimitInput}
          onPresetLimitChange={onPresetLimitChange}
          onCustomLimitInputChange={setCustomLimitInput}
          onApplyCustomLimit={onApplyCustomLimit}
        />
        <div className="min-h-0 overflow-hidden">
          <QoraTransactionsTable
            transactions={paged.transactions}
            productTypes={productTypes}
            loading={loading}
            onOpenDetail={(t) => void openDetail(t)}
          />
        </div>
        <QoraTransactionsPagination
          startIndex={startIndex}
          endIndex={endIndex}
          total={paged.total}
          page={paged.page}
          totalPages={paged.totalPages}
          loading={loading}
          onPageChange={goToPage}
        />
      </QoraTransactionsShell>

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
