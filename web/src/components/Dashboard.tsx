"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  Field,
  FormSection,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { AdminListEmpty, AdminListStack } from "@/components/ui/AdminListStack";
import { AdminListRow } from "@/components/ui/AdminListRow";
import { Modal } from "@/components/ui/Modal";
import { bannerInfo, cardPanel } from "@/lib/uiClasses";
import { useFlash } from "@/components/flash/FlashProvider";
import {
  balanceSourceLabelById,
  balanceSourceOptionLabel,
  balanceSummaryLabel,
} from "@/lib/balanceSourceLabel";
import { copy, productTypeHint } from "@/lib/copy";
import { Button } from "@/components/ui/Button";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  createTransaction,
  formatRupiah,
  getBalances,
  getFeeRecommendations,
  getProductTypes,
  getBalanceSources,
  getTransactions,
  productTypeLabel,
  sourceMenuLabel,
} from "@/lib/api";
import { matchFeeRecommendation } from "@/lib/feeRecommendation";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import { formatTransactionLabelFromTx } from "@/lib/transactionId";
import type {
  BalanceSource,
  BalanceSummary,
  FeeRecommendation,
  ProductType,
  Transaction,
} from "@/lib/types";

const t = copy.transaction;

const CATAT_IN_MODE_STORAGE_KEY = "qora-catat-in-mode";

type CatatInMode = "sale" | "simple";

function readStoredCatatInMode(): CatatInMode {
  if (typeof window === "undefined") return "sale";
  const v = window.localStorage.getItem(CATAT_IN_MODE_STORAGE_KEY);
  return v === "simple" ? "simple" : "sale";
}

const DEDICATED_PRODUCT_MENU: Record<
  string,
  { href: string; menuLabel: string }
> = {
  accessory: { href: "/jual-stok", menuLabel: "Jual stok" },
  fuel_retail: { href: "/jual-stok", menuLabel: "Jual stok" },
  consignment: { href: "/titip-jual", menuLabel: "Titip jual" },
};

function marginFromPrices(buy: string, sell: string): string | null {
  const b = Number(buy);
  const s = Number(sell);
  if (!Number.isFinite(b) || !Number.isFinite(s)) return null;
  return String(Math.max(0, Math.round(s - b)));
}

export function Dashboard() {
  const flash = useFlash();
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [balances, setBalances] = useState<BalanceSummary[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [feeRecommendations, setFeeRecommendations] = useState<
    FeeRecommendation[]
  >([]);
  const [feeEdited, setFeeEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDedicatedOpen, setConfirmDedicatedOpen] = useState(false);
  const [detailTransaction, setDetailTransaction] =
    useState<Transaction | null>(null);

  const [balanceSourceId, setBalanceSourceId] = useState("");
  const [modalSourceId, setModalSourceId] = useState("");
  const [inflowSourceId, setInflowSourceId] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [catatInMode, setCatatInMode] = useState<CatatInMode>("sale");
  const [productType, setProductType] = useState("pulsa");
  const [amount, setAmount] = useState("");
  const [buyPrice, setBuyPrice] = useState("");
  const [sellPrice, setSellPrice] = useState("");
  const [fee, setFee] = useState("0");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  // Filter out fuel purchase product type for the "Catat transaksi" fo
  const catatProductTypes = useMemo(
    () => productTypes.filter((p) => p.value !== "fuel_purchase"),
    [productTypes],
  );

  const balanceBySource = useMemo(() => {
    const m = new Map<string, string>();
    for (const b of balances) {
      m.set(b.balanceSourceId, b.balance);
    }
    return m;
  }, [balances]);

  const outSourceBalanceHint = useMemo(() => {
    if (direction !== "out" || !balanceSourceId) return null;
    const bal = balanceBySource.get(balanceSourceId);
    if (bal == null) return null;
    const label = balanceSourceLabelById(
      balanceSourceId,
      sources,
      balances,
    );
    return `Sisa saldo ${label}: ${formatRupiah(bal)}`;
  }, [balanceBySource, balanceSourceId, balances, direction, sources]);

  const splitModalBalanceHint = useMemo(() => {
    if (direction !== "in" || !modalSourceId) return null;
    const bal = balanceBySource.get(modalSourceId);
    if (bal == null) return null;
    const label = balanceSourceLabelById(modalSourceId, sources, balances);
    return `Sisa saldo ${label}: ${formatRupiah(bal)}`;
  }, [balanceBySource, balances, direction, modalSourceId, sources]);

  const applyDashboard = useCallback(async (isActive: () => boolean) => {
    const [s, b, tx, p, feeRec] = await Promise.all([
      getBalanceSources(),
      getBalances(),
      getTransactions(),
      getProductTypes(),
      getFeeRecommendations(),
    ]);
    if (!isActive()) return;
    setSources(s);
    setBalances(b);
    setTransactions(tx);
    setProductTypes(p);
    setFeeRecommendations(feeRec);
    const forCatat = p.filter((x) => x.value !== "fuel_purchase");
    if (forCatat.length > 0) {
      setProductType((prev) =>
        forCatat.some((x) => x.value === prev) ? prev : forCatat[0].value,
      );
    }
    setBalanceSourceId((prev) => prev || s[0]?.id || "");
    const ppob = s.find((x) => x.kind === "ppob");
    const cash = s.find((x) => x.kind === "cash");
    setModalSourceId((prev) => prev || ppob?.id || s[0]?.id || "");
    setInflowSourceId((prev) => prev || cash?.id || s[0]?.id || "");
  }, []);

  useAsyncMount(async (isActive) => {
    setCatatInMode(readStoredCatatInMode());
    try {
      await applyDashboard(isActive);
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : t.errorGeneric);
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [applyDashboard, flash]);

  const refresh = useCallback(async () => {
    try {
      await applyDashboard(() => true);
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : t.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [applyDashboard, flash]);

  const isSaleInflow = direction === "in" && catatInMode === "sale";

  const simpleInflowBalanceHint = useMemo(() => {
    if (direction !== "in" || catatInMode !== "simple" || !inflowSourceId) {
      return null;
    }
    const bal = balanceBySource.get(inflowSourceId);
    if (bal == null) return null;
    const label = balanceSourceLabelById(inflowSourceId, sources, balances);
    return `Sisa saldo ${label}: ${formatRupiah(bal)}`;
  }, [
    balanceBySource,
    balances,
    catatInMode,
    direction,
    inflowSourceId,
    sources,
  ]);

  function setCatatInModePersisted(mode: CatatInMode) {
    setCatatInMode(mode);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CATAT_IN_MODE_STORAGE_KEY, mode);
    }
    if (mode === "simple") {
      setBuyPrice("");
      setSellPrice("");
      setFeeEdited(false);
      setFee("0");
    } else {
      setAmount("");
    }
  }

  const recommendedFee = useMemo(() => {
    if (!isSaleInflow || !sellPrice.trim()) return null;
    return matchFeeRecommendation(
      feeRecommendations,
      productType,
      sellPrice,
    );
  }, [sellPrice, direction, feeRecommendations, productType]);

  const marginFee = useMemo(
    () => marginFromPrices(buyPrice, sellPrice),
    [buyPrice, sellPrice],
  );

  const feeForSubmit = isSaleInflow
    ? feeEdited
      ? fee
      : (marginFee ?? fee)
    : direction === "in"
      ? fee || "0"
      : "0";

  const feeDisplay = isSaleInflow
    ? feeEdited
      ? fee
      : (marginFee ?? fee)
    : fee;

  const dedicatedMenu = DEDICATED_PRODUCT_MENU[productType];
  const selectedProductLabel = productTypeLabel(productType, productTypes);

  async function performSubmit() {
    if (submitting) return;
    setSubmitting(true);
    const txAmount =
      direction === "in"
        ? isSaleInflow
          ? sellPrice
          : amount
        : amount;
    const split =
      isSaleInflow &&
      modalSourceId &&
      inflowSourceId &&
      modalSourceId !== inflowSourceId;
    try {
      const saved = await createTransaction({
        balanceSourceId:
          direction === "in" ? inflowSourceId : balanceSourceId,
        modalSourceId: split ? modalSourceId : undefined,
        inflowSourceId: split ? inflowSourceId : undefined,
        direction,
        productType,
        amount: txAmount,
        fee: feeForSubmit || "0",
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      setAmount("");
      setBuyPrice("");
      setSellPrice("");
      setFee("0");
      setFeeEdited(false);
      setExternalRef("");
      setNote("");
      const trxLabel = formatTransactionLabelFromTx(saved);
      flash.showSuccess(
        trxLabel !== "—"
          ? `Transaksi tercatat — ${trxLabel}`
          : "Transaksi tercatat",
      );
      await refresh();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (dedicatedMenu) {
      setConfirmDedicatedOpen(true);
      return;
    }
    await performSubmit();
  }

  async function confirmDedicatedSubmit() {
    await performSubmit();
    setConfirmDedicatedOpen(false);
  }

  if (loading) {
    return (
      <p className="text-center text-muted py-12">Memuat Qora Book…</p>
    );
  }

  return (
    <AppPage className="flex flex-col gap-8">
      <PageHeader title="Qora Book" subtitle={t.pageSubtitle} />

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">
          Sisa saldo per sumber
        </h2>
        {balances.length === 0 ? (
          <EmptyState title={t.emptySourcesTitle}>{t.emptySourcesBody}</EmptyState>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {balances.map((b) => (
              <li
                key={b.balanceSourceId}
                className={`${cardPanel} px-4 py-3`}
              >
                <p className="text-sm text-muted">{balanceSummaryLabel(b)}</p>
                <p className="text-lg font-semibold text-foreground">
                  {formatRupiah(b.balance)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-foreground">Catat transaksi</h2>
        {sources.length === 0 ? (
          <InputEmptyInForm />
        ) : (
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-5">
            <FormSection title="Sumber & arah">
              <Field
                label="Arah uang"
                htmlFor="tx-direction"
                hint={t.directionHint}
              >
                <select
                  id="tx-direction"
                  className={selectClassName()}
                  value={direction}
                  onChange={(e) => {
                    const next = e.target.value as "in" | "out";
                    setDirection(next);
                    if (next === "out") {
                      setFeeEdited(false);
                      setFee("0");
                      setBuyPrice("");
                      setSellPrice("");
                    }
                  }}
                >
                  <option value="in">Uang masuk</option>
                  <option value="out">Uang keluar</option>
                </select>
              </Field>
              {direction === "in" && (
                <Field
                  label={t.catatInModeLabel}
                  htmlFor="tx-in-mode"
                  hint={t.catatInModeHint}
                >
                  <div
                    id="tx-in-mode"
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label={t.catatInModeLabel}
                  >
                    <button
                      type="button"
                      className={
                        catatInMode === "sale"
                          ? "rounded-lg border border-brand bg-brand/10 px-3 py-2 text-sm font-medium text-foreground"
                          : "rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted hover:bg-hover"
                      }
                      onClick={() => setCatatInModePersisted("sale")}
                    >
                      {t.catatInModeSale}
                    </button>
                    <button
                      type="button"
                      className={
                        catatInMode === "simple"
                          ? "rounded-lg border border-brand bg-brand/10 px-3 py-2 text-sm font-medium text-foreground"
                          : "rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted hover:bg-hover"
                      }
                      onClick={() => setCatatInModePersisted("simple")}
                    >
                      {t.catatInModeSimple}
                    </button>
                  </div>
                </Field>
              )}
              {direction === "in" && isSaleInflow ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label={t.modalSourceLabel}
                    htmlFor="tx-modal"
                    hint={splitModalBalanceHint ?? t.modalSourceHint}
                  >
                    <select
                      id="tx-modal"
                      className={selectClassName()}
                      value={modalSourceId}
                      onChange={(e) => setModalSourceId(e.target.value)}
                      required
                    >
                      {sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {balanceSourceOptionLabel(s)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label={t.inflowSourceLabel}
                    htmlFor="tx-inflow"
                    hint={t.inflowSourceHint}
                  >
                    <select
                      id="tx-inflow"
                      className={selectClassName()}
                      value={inflowSourceId}
                      onChange={(e) => setInflowSourceId(e.target.value)}
                      required
                    >
                      {sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {balanceSourceOptionLabel(s)}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              ) : direction === "in" ? (
                <Field
                  label={t.inflowSourceLabel}
                  htmlFor="tx-inflow-simple"
                  hint={simpleInflowBalanceHint ?? t.inflowSourceHint}
                >
                  <select
                    id="tx-inflow-simple"
                    className={selectClassName()}
                    value={inflowSourceId}
                    onChange={(e) => setInflowSourceId(e.target.value)}
                    required
                  >
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        {balanceSourceOptionLabel(s)}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <Field
                  label="Sumber saldo"
                  htmlFor="tx-source"
                  hint={outSourceBalanceHint ?? t.balanceSourceHint}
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
                        {balanceSourceOptionLabel(s)}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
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
                  {catatProductTypes.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </Field>
            </FormSection>

            <FormSection title="Nominal">
              {isSaleInflow && recommendedFee && (
                <div
                  className={`${bannerInfo} mb-1 flex flex-wrap items-center gap-2`}
                >
                  <span>
                    {t.feeRecommendBanner}{" "}
                    <strong>{formatRupiah(recommendedFee)}</strong>
                  </span>
                  {(!feeEdited || feeDisplay !== recommendedFee) && (
                    <button
                      type="button"
                      className="rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium hover:bg-hover"
                      onClick={() => {
                        setFee(recommendedFee);
                        setFeeEdited(false);
                      }}
                    >
                      {t.feeRecommendUse}
                    </button>
                  )}
                </div>
              )}
              {isSaleInflow ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-start">
                  <Field
                    label={t.buyPriceLabel}
                    htmlFor="tx-buy"
                    hint={t.buyPriceHint}
                  >
                    <input
                      id="tx-buy"
                      type="number"
                      min="0"
                      step="1"
                      placeholder={t.buyPricePlaceholder}
                      className={inputClassName()}
                      value={buyPrice}
                      onChange={(e) => setBuyPrice(e.target.value)}
                    />
                  </Field>
                  <Field
                    label={t.sellPriceLabel}
                    htmlFor="tx-sell"
                    hint={t.sellPriceHint}
                  >
                    <input
                      id="tx-sell"
                      type="number"
                      min="1"
                      step="1"
                      required
                      placeholder={t.sellPricePlaceholder}
                      className={inputClassName()}
                      value={sellPrice}
                      onChange={(e) => setSellPrice(e.target.value)}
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
                      value={feeDisplay}
                      onChange={(e) => {
                        setFee(e.target.value);
                        setFeeEdited(true);
                      }}
                    />
                  </Field>
                </div>
              ) : direction === "in" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-start">
                  <Field
                    label={t.simpleInAmountLabel}
                    htmlFor="tx-amount-in"
                    hint={t.simpleInAmountHint}
                  >
                    <input
                      id="tx-amount-in"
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
                    htmlFor="tx-fee-simple"
                    hint={t.feeHint}
                  >
                    <input
                      id="tx-fee-simple"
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
              ) : (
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
              )}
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

            <Button
              type="submit"
              fullWidth
              loading={submitting}
              loadingLabel="Menyimpan…"
              className="py-3"
            >
              Simpan transaksi
            </Button>
          </form>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            5 transaksi terakhir
          </h2>
          <Link
            href="/transaksi"
            className="text-xs font-medium text-brand hover:underline"
          >
            Lihat semua transaksi →
          </Link>
        </div>
        <AdminListStack className="mt-0">
          {transactions.length === 0 && (
            <AdminListEmpty>
              Belum ada transaksi — catat transaksi pertama di atas.
            </AdminListEmpty>
          )}
          {transactions.map((tx) => (
            <AdminListRow
              key={tx.id}
              onDoubleClick={() => setDetailTransaction(tx)}
              title={
                <>
                  {productTypeLabel(tx.productType, productTypes)} ·{" "}
                  {balanceSourceLabelById(
                    tx.balanceSourceId,
                    sources,
                    balances,
                    tx.balanceSourceName,
                  )}
                </>
              }
              meta={
                <>
                  <span className="font-mono text-xs text-muted">
                    {formatTransactionLabelFromTx(tx)}
                  </span>
                  {" · "}
                  {tx.direction === "in" ? "Uang masuk" : "Uang keluar"}
                  {tx.note ? ` — ${tx.note}` : ""}
                </>
              }
              actions={
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Lihat detail transaksi ${formatTransactionLabelFromTx(tx)}`}
                    onClick={() => setDetailTransaction(tx)}
                  >
                    Detail
                  </Button>
                  <span
                    className={
                      tx.direction === "in"
                        ? "text-sm font-semibold text-success"
                        : "text-sm font-semibold text-amber-800 dark:text-amber-400"
                    }
                  >
                    {tx.direction === "in" ? "+" : "−"}
                    {formatRupiah(transactionBalanceTotal(tx))}
                  </span>
                </>
              }
            />
          ))}
        </AdminListStack>
      </section>

      <Modal
        open={confirmDedicatedOpen && dedicatedMenu !== undefined}
        title="Konfirmasi pencatatan"
        onClose={() => {
          if (!submitting) setConfirmDedicatedOpen(false);
        }}
        footer={
          dedicatedMenu ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                disabled={submitting}
                onClick={() => setConfirmDedicatedOpen(false)}
              >
                Batal
              </Button>
              <Link
                href={dedicatedMenu.href}
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-hover"
              >
                Buka {dedicatedMenu.menuLabel}
              </Link>
              <Button
                type="button"
                className="flex-1"
                loading={submitting}
                loadingLabel="Menyimpan…"
                onClick={() => void confirmDedicatedSubmit()}
              >
                Ya, tetap catat
              </Button>
            </div>
          ) : undefined
        }
      >
        {dedicatedMenu && (
          <div className="space-y-2 text-sm">
            <p className="text-foreground">
              Apakah Anda yakin melakukan pencatatan{" "}
              <strong>{selectedProductLabel}</strong>, karena jenis ini sudah
              ada menu nya tersendiri?
            </p>
            <p className="text-muted">
              Untuk pengelolaan stok dan HPP/titipan yang rapi, disarankan
              mencatat lewat menu <strong>{dedicatedMenu.menuLabel}</strong>.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={detailTransaction !== null}
        title="Detail transaksi"
        onClose={() => setDetailTransaction(null)}
      >
        {detailTransaction && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">ID transaksi</dt>
              <dd className="font-mono font-medium">
                {formatTransactionLabelFromTx(detailTransaction)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Waktu</dt>
              <dd className="font-medium">
                {new Date(detailTransaction.createdAt).toLocaleString("id-ID")}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Status</dt>
              <dd>
                {(detailTransaction.status ?? "active") === "voided"
                  ? "Dibatalkan"
                  : "Aktif"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Sumber</dt>
              <dd>
                {balanceSourceLabelById(
                  detailTransaction.balanceSourceId,
                  sources,
                  balances,
                  detailTransaction.balanceSourceName,
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Jenis</dt>
              <dd>{productTypeLabel(detailTransaction.productType, productTypes)}</dd>
            </div>
            <div>
              <dt className="text-muted">Halaman / menu</dt>
              <dd>{sourceMenuLabel(detailTransaction.sourceMenu)}</dd>
            </div>
            <div>
              <dt className="text-muted">Arah</dt>
              <dd>
                {detailTransaction.direction === "in" ? "Masuk" : "Keluar"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Nominal</dt>
              <dd>{formatRupiah(detailTransaction.amount)}</dd>
            </div>
            {parseFloat(detailTransaction.fee || "0") > 0 && (
              <div>
                <dt className="text-muted">Komisi</dt>
                <dd>{formatRupiah(detailTransaction.fee)}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted">Jumlah transaksi</dt>
              <dd className="font-medium">
                {formatRupiah(transactionBalanceTotal(detailTransaction))}
              </dd>
            </div>
            {detailTransaction.externalRef && (
              <div className="sm:col-span-2">
                <dt className="text-muted">ID PPOB / referensi eksternal</dt>
                <dd>{detailTransaction.externalRef}</dd>
              </div>
            )}
            {detailTransaction.note && (
              <div className="sm:col-span-2">
                <dt className="text-muted">Catatan</dt>
                <dd>{detailTransaction.note}</dd>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </AppPage>
  );
}

function InputEmptyInForm() {
  return (
    <div className="mt-4">
      <EmptyState title={t.emptySourcesTitle}>{t.emptySourcesBody}</EmptyState>
    </div>
  );
}