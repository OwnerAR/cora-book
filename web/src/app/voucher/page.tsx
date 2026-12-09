"use client";

import { useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { copy } from "@/lib/copy";
import {
  btnPrimaryFull,
  marginPreviewBox,
  marginPreviewHint,
  tabActive,
  tabIdle,
} from "@/lib/uiClasses";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  formatRupiah,
  getActivationProfiles,
  getBalanceSources,
  getInventoryStock,
  getInventoryVariants,
  sellActVoucher,
  sellAccessory,
  sellReadyVoucher,
} from "@/lib/api";
import type {
  ActivationProfile,
  BalanceSource,
  ProductVariant,
  StockLevel,
} from "@/lib/types";

const v = copy.voucher;

function parseNum(s: string): number | null {
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function VoucherSellContent() {
  const [tab, setTab] = useState<"act" | "ready" | "accessory">("act");
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [profiles, setProfiles] = useState<ActivationProfile[]>([]);
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const [profileId, setProfileId] = useState("");
  const [blankVariantId, setBlankVariantId] = useState("");
  const [ppobSourceId, setPpobSourceId] = useState("");
  const [cashSourceId, setCashSourceId] = useState("");
  const [ppobAmount, setPpobAmount] = useState("");
  const [sellAmount, setSellAmount] = useState("");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  const [readyVariantId, setReadyVariantId] = useState("");
  const [readySell, setReadySell] = useState("");
  const [readyCashId, setReadyCashId] = useState("");

  const [accessoryVariantId, setAccessoryVariantId] = useState("");
  const [accessorySell, setAccessorySell] = useState("");
  const [accessoryCashId, setAccessoryCashId] = useState("");
  const [accessoryQty, setAccessoryQty] = useState("1");

  useAsyncMount(async (isActive) => {
    try {
      const [varList, st, p, b] = await Promise.all([
        getInventoryVariants(),
        getInventoryStock(),
        getActivationProfiles(),
        getBalanceSources(),
      ]);
      if (!isActive()) return;
      setVariants(varList);
      setStock(st);
      setProfiles(p);
      setSources(b);
      const cash = b.find((x) => x.kind === "cash");
      const ppob = b.find((x) => x.kind === "ppob");
      if (cash) {
        setCashSourceId(cash.id);
        setReadyCashId(cash.id);
        setAccessoryCashId(cash.id);
      }
      if (ppob) setPpobSourceId(ppob.id);
      const blanks = varList.filter((x) => x.variantType === "voucher_blank");
      if (blanks[0]) setBlankVariantId(blanks[0].id);
      const ready = varList.filter((x) => x.variantType === "voucher_ready");
      if (ready[0]) {
        setReadyVariantId(ready[0].id);
        if (ready[0].defaultSellPrice) setReadySell(ready[0].defaultSellPrice);
      }
      const acc = varList.filter((x) => x.variantType === "accessory");
      if (acc[0]) {
        setAccessoryVariantId(acc[0].id);
        if (acc[0].defaultSellPrice) setAccessorySell(acc[0].defaultSellPrice);
      }
      if (p[0]) {
        setProfileId(p[0].id);
        applyProfile(p[0]);
      }
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, []);

  function qtyOf(variantId: string) {
    return stock.find((s) => s.variantId === variantId)?.qty ?? 0;
  }

  function applyProfile(p: ActivationProfile) {
    setBlankVariantId(p.blankVariantId);
    setPpobAmount(p.defaultPpobAmount);
    if (p.defaultSellPrice) setSellAmount(p.defaultSellPrice);
  }

  const blankVariant = variants.find((x) => x.id === blankVariantId);
  const readyVariant = variants.find((x) => x.id === readyVariantId);
  const accessoryVariant = variants.find((x) => x.id === accessoryVariantId);

  const actMarginEst = useMemo(() => {
    const sell = parseNum(sellAmount);
    const ppob = parseNum(ppobAmount);
    const hpp = parseNum(blankVariant?.costPrice ?? "");
    if (sell === null || ppob === null || hpp === null) return null;
    return sell - (hpp + ppob);
  }, [sellAmount, ppobAmount, blankVariant]);

  const readyMarginEst = useMemo(() => {
    const sell = parseNum(readySell);
    const hpp = parseNum(readyVariant?.costPrice ?? "");
    if (sell === null || hpp === null) return null;
    return sell - hpp;
  }, [readySell, readyVariant]);

  const accessoryMarginEst = useMemo(() => {
    const sell = parseNum(accessorySell);
    const hpp = parseNum(accessoryVariant?.costPrice ?? "");
    const qty = parseNum(accessoryQty) ?? 1;
    if (sell === null || hpp === null) return null;
    return sell * qty - hpp * qty;
  }, [accessorySell, accessoryVariant, accessoryQty]);

  async function onAct(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    try {
      const sale = await sellActVoucher({
        blankVariantId,
        ppobSourceId,
        cashSourceId,
        ppobAmount,
        sellAmount,
        profileId: profileId || undefined,
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      setOk(
        `Act voucher fisik tersimpan. Untung ${formatRupiah(sale.margin)}`,
      );
      setStock(await getInventoryStock());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  async function onAccessory(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    try {
      const sale = await sellAccessory({
        variantId: accessoryVariantId,
        cashSourceId: accessoryCashId,
        sellAmount: accessorySell,
        qty: Number(accessoryQty) || 1,
        note: note || undefined,
      });
      setOk(`Aksesoris terjual. Untung ${formatRupiah(sale.margin)}`);
      setStock(await getInventoryStock());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  async function onReady(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    try {
      const sale = await sellReadyVoucher({
        readyVariantId,
        cashSourceId: readyCashId,
        sellAmount: readySell,
        note: note || undefined,
      });
      setOk(`Voucher jadi terjual. Untung ${formatRupiah(sale.margin)}`);
      setStock(await getInventoryStock());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  const ppobSources = sources.filter((s) => s.kind === "ppob");
  const cashSources = sources.filter((s) => s.kind === "cash");
  const blankOptions = variants.filter((x) => x.variantType === "voucher_blank");
  const readyOptions = variants.filter((x) => x.variantType === "voucher_ready");
  const accessoryOptions = variants.filter((x) => x.variantType === "accessory");
  const noVariants =
    blankOptions.length === 0 &&
    readyOptions.length === 0 &&
    accessoryOptions.length === 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title="Jual voucher kuota" subtitle={v.pageSubtitle} />

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("act")}
          className={`min-h-11 rounded-lg px-4 py-2 text-sm ${tab === "act" ? tabActive : tabIdle}`}
        >
          Isi kuota (voucher kosong)
        </button>
        <button
          type="button"
          onClick={() => setTab("ready")}
          className={`min-h-11 rounded-lg px-4 py-2 text-sm ${tab === "ready" ? tabActive : tabIdle}`}
        >
          Jual stok sudah jadi
        </button>
        <button
          type="button"
          onClick={() => setTab("accessory")}
          className={`min-h-11 rounded-lg px-4 py-2 text-sm ${tab === "accessory" ? tabActive : tabIdle}`}
        >
          {v.accessoryTab}
        </button>
      </div>

      {error && (
        <div className="mt-3">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
      {ok && (
        <div className="mt-3">
          <Alert variant="success">{ok}</Alert>
        </div>
      )}

      {noVariants ? (
        <VoucherEmpty />
      ) : tab === "act" ? (
        blankOptions.length === 0 ? (
          <VoucherEmpty />
        ) : (
          <form
            onSubmit={onAct}
            className="mt-6 flex flex-col gap-4 rounded-xl border bg-white p-4"
          >
            <Field
              label="Paket sering dipakai"
              htmlFor="v-profile"
              optional
              hint={v.profileHint}
            >
              <select
                id="v-profile"
                className={selectClassName()}
                value={profileId}
                onChange={(e) => {
                  setProfileId(e.target.value);
                  const p = profiles.find((x) => x.id === e.target.value);
                  if (p) applyProfile(p);
                }}
              >
                <option value="">Isi manual</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={`Voucher kosong (stok: ${qtyOf(blankVariantId)} lembar)`}
              htmlFor="v-blank"
              hint={v.blankHint}
            >
              <select
                id="v-blank"
                className={selectClassName()}
                value={blankVariantId}
                onChange={(e) => setBlankVariantId(e.target.value)}
                required
              >
                {blankOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — modal lembar {formatRupiah(item.costPrice)}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Saldo PPOB yang terpotong"
              htmlFor="v-ppob-src"
              hint={v.ppobSourceHint}
            >
              <select
                id="v-ppob-src"
                className={selectClassName()}
                value={ppobSourceId}
                onChange={(e) => setPpobSourceId(e.target.value)}
                required
              >
                {ppobSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Nominal potongan PPOB (Rp)"
              htmlFor="v-ppob-amt"
              hint={v.ppobAmountHint}
            >
              <input
                id="v-ppob-amt"
                type="number"
                required
                placeholder={v.ppobAmountPlaceholder}
                className={inputClassName()}
                value={ppobAmount}
                onChange={(e) => setPpobAmount(e.target.value)}
              />
            </Field>
            <Field label="Uang masuk ke" htmlFor="v-cash" hint={v.cashHint}>
              <select
                id="v-cash"
                className={selectClassName()}
                value={cashSourceId}
                onChange={(e) => setCashSourceId(e.target.value)}
                required
              >
                {cashSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Harga jual ke pelanggan (Rp)"
              htmlFor="v-sell"
              hint={v.sellHint}
            >
              <input
                id="v-sell"
                type="number"
                required
                placeholder={v.sellPlaceholder}
                className={inputClassName()}
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
              />
            </Field>
            {actMarginEst !== null && (
              <p className={marginPreviewBox}>
                {v.marginPreview}:{" "}
                <strong>{formatRupiah(actMarginEst)}</strong>
                <span className={marginPreviewHint}>
                  Jual − (modal voucher kosong + potongan PPOB)
                </span>
              </p>
            )}
            <Field
              label="ID transaksi PPOB"
              htmlFor="v-ref"
              optional
              hint={copy.transaction.externalRefHint}
            >
              <input
                id="v-ref"
                className={inputClassName()}
                placeholder={copy.transaction.externalRefPlaceholder}
                value={externalRef}
                onChange={(e) => setExternalRef(e.target.value)}
              />
            </Field>
            <Field
              label="Catatan"
              htmlFor="v-note"
              optional
              hint={copy.transaction.noteHint}
            >
              <input
                id="v-note"
                className={inputClassName()}
                placeholder={copy.transaction.notePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <button
              type="submit"
              className={btnPrimaryFull}
            >
              Simpan penjualan act
            </button>
          </form>
        )
      ) : tab === "accessory" ? (
        accessoryOptions.length === 0 ? (
          <VoucherEmpty />
        ) : (
          <form
            onSubmit={onAccessory}
            className="mt-6 flex flex-col gap-4 rounded-xl border bg-white p-4"
          >
            <Field
              label={`Aksesoris (stok: ${qtyOf(accessoryVariantId)} pcs)`}
              htmlFor="v-acc"
              hint={v.accessoryHint}
            >
              <select
                id="v-acc"
                className={selectClassName()}
                value={accessoryVariantId}
                onChange={(e) => {
                  setAccessoryVariantId(e.target.value);
                  const item = variants.find((x) => x.id === e.target.value);
                  if (item?.defaultSellPrice) setAccessorySell(item.defaultSellPrice);
                }}
                required
              >
                {accessoryOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — HPP referensi {formatRupiah(item.costPrice)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Jumlah" htmlFor="v-acc-qty">
              <input
                id="v-acc-qty"
                type="number"
                min={1}
                required
                className={inputClassName()}
                value={accessoryQty}
                onChange={(e) => setAccessoryQty(e.target.value)}
              />
            </Field>
            <Field label="Uang masuk ke" htmlFor="v-acc-cash" hint={v.cashHint}>
              <select
                id="v-acc-cash"
                className={selectClassName()}
                value={accessoryCashId}
                onChange={(e) => setAccessoryCashId(e.target.value)}
              >
                {cashSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Harga jual per pcs (Rp)" htmlFor="v-acc-sell" hint={v.sellHint}>
              <input
                id="v-acc-sell"
                type="number"
                required
                placeholder={v.sellPlaceholder}
                className={inputClassName()}
                value={accessorySell}
                onChange={(e) => setAccessorySell(e.target.value)}
              />
            </Field>
            {accessoryMarginEst !== null && (
              <p className={marginPreviewBox}>
                {v.marginPreview}: <strong>{formatRupiah(accessoryMarginEst)}</strong>
                <span className={marginPreviewHint}>
                  Perkiraan kasir — untung final pakai HPP FIFO di server.
                </span>
              </p>
            )}
            <button
              type="submit"
              className={btnPrimaryFull}
            >
              Jual aksesoris
            </button>
          </form>
        )
      ) : readyOptions.length === 0 ? (
        <VoucherEmpty />
      ) : (
        <form
          onSubmit={onReady}
          className="mt-6 flex flex-col gap-4 rounded-xl border bg-white p-4"
        >
          <Field
            label={`Voucher jadi (stok: ${qtyOf(readyVariantId)} lembar)`}
            htmlFor="v-ready"
            hint={v.readyHint}
          >
            <select
              id="v-ready"
              className={selectClassName()}
              value={readyVariantId}
              onChange={(e) => {
                setReadyVariantId(e.target.value);
                const item = variants.find((x) => x.id === e.target.value);
                if (item?.defaultSellPrice) setReadySell(item.defaultSellPrice);
              }}
              required
            >
              {readyOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — modal {formatRupiah(item.costPrice)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Uang masuk ke" htmlFor="v-ready-cash" hint={v.cashHint}>
            <select
              id="v-ready-cash"
              className={selectClassName()}
              value={readyCashId}
              onChange={(e) => setReadyCashId(e.target.value)}
            >
              {cashSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Harga jual (Rp)"
            htmlFor="v-ready-sell"
            hint={v.sellHint}
          >
            <input
              id="v-ready-sell"
              type="number"
              required
              placeholder={v.sellPlaceholder}
              className={inputClassName()}
              value={readySell}
              onChange={(e) => setReadySell(e.target.value)}
            />
          </Field>
          {readyMarginEst !== null && (
            <p className={marginPreviewBox}>
              {v.marginPreview}: <strong>{formatRupiah(readyMarginEst)}</strong>
            </p>
          )}
          <button
            type="submit"
            className={btnPrimaryFull}
          >
            Jual voucher jadi
          </button>
        </form>
      )}
    </div>
  );
}

function VoucherEmpty() {
  return (
    <div className="mt-6">
      <EmptyState title={v.emptyVariantsTitle}>{v.emptyVariantsBody}</EmptyState>
    </div>
  );
}

export default function VoucherPage() {
  return (
    <AuthGate>
      <VoucherSellContent />
    </AuthGate>
  );
}