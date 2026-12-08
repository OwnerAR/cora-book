"use client";

import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import {
  formatRupiah,
  getActivationProfiles,
  getBalanceSources,
  getInventoryStock,
  getInventoryVariants,
  sellActVoucher,
  sellReadyVoucher,
} from "@/lib/api";
import type {
  ActivationProfile,
  BalanceSource,
  ProductVariant,
  StockLevel,
} from "@/lib/types";

function VoucherSellContent() {
  const [tab, setTab] = useState<"act" | "ready">("act");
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

  useEffect(() => {
    Promise.all([
      getInventoryVariants(),
      getInventoryStock(),
      getActivationProfiles(),
      getBalanceSources(),
    ])
      .then(([v, s, p, b]) => {
        setVariants(v);
        setStock(s);
        setProfiles(p);
        setSources(b);
        const cash = b.find((x) => x.kind === "cash");
        const ppob = b.find((x) => x.kind === "ppob");
        if (cash) setCashSourceId(cash.id);
        if (ppob) setPpobSourceId(ppob.id);
        if (cash) setReadyCashId(cash.id);
        const blanks = v.filter((x) => x.variantType === "voucher_blank");
        if (blanks[0]) setBlankVariantId(blanks[0].id);
        const ready = v.filter((x) => x.variantType === "voucher_ready");
        if (ready[0]) setReadyVariantId(ready[0].id);
        if (p[0]) {
          setProfileId(p[0].id);
          applyProfile(p[0]);
        }
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Gagal memuat"),
      );
  }, []);

  function qtyOf(variantId: string) {
    return stock.find((s) => s.variantId === variantId)?.qty ?? 0;
  }

  function applyProfile(p: ActivationProfile) {
    setBlankVariantId(p.blankVariantId);
    setPpobAmount(p.defaultPpobAmount);
    if (p.defaultSellPrice) setSellAmount(p.defaultSellPrice);
  }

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
      const s = await getInventoryStock();
      setStock(s);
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
      const s = await getInventoryStock();
      setStock(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    }
  }

  const ppobSources = sources.filter((s) => s.kind === "ppob");
  const cashSources = sources.filter((s) => s.kind === "cash");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-xl font-bold text-zinc-900">Jual voucher kuota</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Act voucher fisik = kosong + potongan PPOB. Voucher jadi = stok siap pakai.
      </p>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab("act")}
          className={`rounded-lg px-4 py-2 text-sm ${tab === "act" ? "bg-zinc-900 text-white" : "bg-white border"}`}
        >
          Act voucher fisik
        </button>
        <button
          type="button"
          onClick={() => setTab("ready")}
          className={`rounded-lg px-4 py-2 text-sm ${tab === "ready" ? "bg-zinc-900 text-white" : "bg-white border"}`}
        >
          Voucher sudah jadi
        </button>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {ok && (
        <p className="mt-3 text-sm text-emerald-700" role="status">
          {ok}
        </p>
      )}

      {tab === "act" ? (
        <form onSubmit={onAct} className="mt-6 space-y-3 rounded-xl border bg-white p-4">
          <label className="block text-sm">
            Profil paket (opsional)
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={profileId}
              onChange={(e) => {
                setProfileId(e.target.value);
                const p = profiles.find((x) => x.id === e.target.value);
                if (p) applyProfile(p);
              }}
            >
              <option value="">Manual</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Voucher kosong (stok: {qtyOf(blankVariantId)})
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={blankVariantId}
              onChange={(e) => setBlankVariantId(e.target.value)}
              required
            >
              {variants
                .filter((v) => v.variantType === "voucher_blank")
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — HPP {formatRupiah(v.costPrice)}
                  </option>
                ))}
            </select>
          </label>
          <label className="block text-sm">
            Saldo PPOB
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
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
          </label>
          <label className="block text-sm">
            Potongan PPOB (Rp)
            <input
              type="number"
              required
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={ppobAmount}
              onChange={(e) => setPpobAmount(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            Kas / uang masuk
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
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
          </label>
          <label className="block text-sm">
            Harga jual (Rp)
            <input
              type="number"
              required
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={sellAmount}
              onChange={(e) => setSellAmount(e.target.value)}
            />
          </label>
          <input
            placeholder="ID transaksi PPOB"
            className="w-full rounded-lg border px-3 py-2 text-sm"
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
          />
          <input
            placeholder="Catatan"
            className="w-full rounded-lg border px-3 py-2 text-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white"
          >
            Simpan act voucher fisik
          </button>
        </form>
      ) : (
        <form onSubmit={onReady} className="mt-6 space-y-3 rounded-xl border bg-white p-4">
          <label className="block text-sm">
            Voucher jadi (stok: {qtyOf(readyVariantId)})
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={readyVariantId}
              onChange={(e) => {
                setReadyVariantId(e.target.value);
                const v = variants.find((x) => x.id === e.target.value);
                if (v?.defaultSellPrice) setReadySell(v.defaultSellPrice);
              }}
              required
            >
              {variants
                .filter((v) => v.variantType === "voucher_ready")
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="block text-sm">
            Kas masuk
            <select
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={readyCashId}
              onChange={(e) => setReadyCashId(e.target.value)}
            >
              {cashSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Harga jual
            <input
              type="number"
              required
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={readySell}
              onChange={(e) => setReadySell(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-3 text-sm font-medium text-white"
          >
            Jual voucher jadi
          </button>
        </form>
      )}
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