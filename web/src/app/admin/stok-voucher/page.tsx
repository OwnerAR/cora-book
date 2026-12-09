"use client";

import { useCallback, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { copy } from "@/lib/copy";
import {
  createAdminActivationProfile,
  createAdminVariant,
  formatRupiah,
  getAdminActivationProfiles,
  getAdminInventoryStock,
  getAdminInventoryVariants,
  getAdminVoucherSales,
  getBranches,
  getMe,
  setAdminStock,
} from "@/lib/api";
import type {
  ActivationProfile,
  Branch,
  ProductVariant,
  StockLevel,
  VoucherSale,
} from "@/lib/types";

function AdminStokVoucherContent() {
  const router = useRouter();
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [profiles, setProfiles] = useState<ActivationProfile[]>([]);
  const [sales, setSales] = useState<VoucherSale[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const [vName, setVName] = useState("");
  const [vProvider, setVProvider] = useState("Telkomsel");
  const [vType, setVType] = useState("voucher_blank");
  const [vCost, setVCost] = useState("");
  const [vSell, setVSell] = useState("");

  const [stockVariantId, setStockVariantId] = useState("");
  const [stockBranchId, setStockBranchId] = useState("");
  const [stockQty, setStockQty] = useState("0");

  const [pName, setPName] = useState("");
  const [pBlankId, setPBlankId] = useState("");
  const [pPpob, setPPpob] = useState("");
  const [pSell, setPSell] = useState("");

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const [v, s, p, sa, b] = await Promise.all([
      getAdminInventoryVariants(),
      getAdminInventoryStock(),
      getAdminActivationProfiles(),
      getAdminVoucherSales(),
      getBranches(),
    ]);
    setVariants(v);
    setStock(s);
    setProfiles(p);
    setSales(sa);
    setBranches(b);
    if (v[0]) setStockVariantId(v[0].id);
    if (b[0]) setStockBranchId(b[0].id);
    const blank = v.find((x) => x.variantType === "voucher_blank");
    if (blank) setPBlankId(blank.id);
  }, [router]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  async function addVariant(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await createAdminVariant({
        name: vName,
        provider: vProvider,
        variantType: vType,
        costPrice: vCost,
        defaultSellPrice: vSell || undefined,
      });
      setOk("Varian ditambahkan");
      setVName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    }
  }

  async function saveStock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await setAdminStock({
        variantId: stockVariantId,
        branchId: stockBranchId,
        qty: Number(stockQty),
      });
      setOk("Stok diperbarui");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    }
  }

  async function addProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createAdminActivationProfile({
        name: pName,
        provider: vProvider,
        blankVariantId: pBlankId,
        defaultPpobAmount: pPpob,
        defaultSellPrice: pSell || undefined,
      });
      setOk("Profil act ditambahkan");
      setPName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    }
  }

  const a = copy.admin;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <PageHeader title="Stok & voucher" subtitle={a.stokSubtitle} />
      {error && (
        <Alert variant="error">{error}</Alert>
      )}
      {ok && <Alert variant="success">{ok}</Alert>}

      <form
        onSubmit={addVariant}
        className="rounded-xl border bg-white p-4 flex flex-col gap-4"
      >
        <h2 className="font-semibold text-sm">Tambah varian</h2>
        <Field label="Nama varian" htmlFor="var-name" hint={a.variantNameHint}>
          <input
            id="var-name"
            required
            placeholder="Voucher kosong Telkomsel"
            className={inputClassName()}
            value={vName}
            onChange={(e) => setVName(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Jenis" htmlFor="var-type" hint="Kosong = diisi kuota; jadi = stok siap jual.">
            <select
              id="var-type"
              className={selectClassName()}
              value={vType}
              onChange={(e) => setVType(e.target.value)}
            >
              <option value="voucher_blank">Voucher kosong</option>
              <option value="voucher_ready">Voucher sudah jadi</option>
            </select>
          </Field>
          <Field label="Provider" htmlFor="var-provider" hint="Mis. Telkomsel, XL.">
            <input
              id="var-provider"
              placeholder="Telkomsel"
              className={inputClassName()}
              value={vProvider}
              onChange={(e) => setVProvider(e.target.value)}
            />
          </Field>
        </div>
        <CostSellInputs
          cost={vCost}
          sell={vSell}
          onCost={setVCost}
          onSell={setVSell}
        />
        <button type="submit" className="bg-zinc-900 text-white rounded-lg px-4 py-2 text-sm">
          Simpan varian
        </button>
      </form>

      <form
        onSubmit={saveStock}
        className="rounded-xl border bg-white p-4 flex flex-col gap-4"
      >
        <h2 className="font-semibold text-sm">Set stok (jumlah lembar)</h2>
        <Field label="Varian" htmlFor="stock-var" hint="Produk yang stoknya dihitung.">
          <select
            id="stock-var"
            className={selectClassName()}
            value={stockVariantId}
            onChange={(e) => setStockVariantId(e.target.value)}
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cabang" htmlFor="stock-branch">
          <select
            id="stock-branch"
            className={selectClassName()}
            value={stockBranchId}
            onChange={(e) => setStockBranchId(e.target.value)}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Jumlah stok" htmlFor="stock-qty" hint="Total lembar di cabang ini.">
          <input
            id="stock-qty"
            type="number"
            min={0}
            placeholder="50"
            className={inputClassName()}
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
          />
        </Field>
        <button type="submit" className="bg-zinc-900 text-white rounded-lg px-4 py-2 text-sm">
          Update stok
        </button>
      </form>

      <form
        onSubmit={addProfile}
        className="rounded-xl border bg-white p-4 flex flex-col gap-4"
      >
        <h2 className="font-semibold text-sm">Profil act voucher fisik</h2>
        <p className="text-xs text-zinc-500 -mt-2">{a.profileActHint}</p>
        <Field label="Nama paket" htmlFor="prof-name" hint="Tampil di menu Voucher kasir.">
          <input
            id="prof-name"
            required
            placeholder="Telkomsel 2GB"
            className={inputClassName()}
            value={pName}
            onChange={(e) => setPName(e.target.value)}
          />
        </Field>
        <Field label="Voucher kosong" htmlFor="prof-blank">
          <select
            id="prof-blank"
            className={selectClassName()}
            value={pBlankId}
            onChange={(e) => setPBlankId(e.target.value)}
          >
          {variants
            .filter((v) => v.variantType === "voucher_blank")
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </Field>
        <CostSellInputs
          cost={pPpob}
          sell={pSell}
          onCost={setPPpob}
          onSell={setPSell}
          ppob
        />
        <button type="submit" className="bg-zinc-900 text-white rounded-lg px-4 py-2 text-sm">
          Simpan profil
        </button>
      </form>

      <section className="rounded-xl border bg-white overflow-x-auto">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">
          Profil act ({profiles.length})
        </h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-zinc-500">
              <th className="px-4 py-2">Nama</th>
              <th className="px-4 py-2">Voucher kosong</th>
              <th className="px-4 py-2">Default PPOB</th>
              <th className="px-4 py-2">Harga jual</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2">{p.blankVariantName ?? p.blankVariantId}</td>
                <td className="px-4 py-2">{formatRupiah(p.defaultPpobAmount)}</td>
                <td className="px-4 py-2">
                  {p.defaultSellPrice
                    ? formatRupiah(p.defaultSellPrice)
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border bg-white overflow-x-auto">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">Stok saat ini</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-zinc-500">
              <th className="px-4 py-2">Varian</th>
              <th className="px-4 py-2">Cabang</th>
              <th className="px-4 py-2">Qty</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((s) => (
              <tr key={`${s.variantId}-${s.branchId}`} className="border-t">
                <td className="px-4 py-2">{s.variantName}</td>
                <td className="px-4 py-2">
                  {branches.find((b) => b.id === s.branchId)?.name ?? s.branchId}
                </td>
                <td className="px-4 py-2">{s.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border bg-white overflow-x-auto">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">Penjualan voucher</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-zinc-500">
              <th className="px-4 py-2">Waktu</th>
              <th className="px-4 py-2">Jenis</th>
              <th className="px-4 py-2">Modal</th>
              <th className="px-4 py-2">Jual</th>
              <th className="px-4 py-2">Untung</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="px-4 py-2 whitespace-nowrap">
                  {new Date(s.createdAt).toLocaleString("id-ID")}
                </td>
                <td className="px-4 py-2">
                  {s.kind === "act_voucher_fisik"
                    ? `Act ${s.profileName || ""}`
                    : s.readyVariantName}
                </td>
                <td className="px-4 py-2">{formatRupiah(s.totalCost)}</td>
                <td className="px-4 py-2">{formatRupiah(s.sellAmount)}</td>
                <td className="px-4 py-2 text-emerald-700">
                  {formatRupiah(s.margin)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function CostSellInputs({
  cost,
  sell,
  onCost,
  onSell,
  ppob,
}: {
  cost: string;
  sell: string;
  onCost: (v: string) => void;
  onSell: (v: string) => void;
  ppob?: boolean;
}) {
  const a = copy.admin;
  const costId = ppob ? "prof-ppob" : "var-cost";
  const sellId = ppob ? "prof-sell" : "var-sell";
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field
        label={ppob ? "Default potongan PPOB (Rp)" : "HPP / modal (Rp)"}
        htmlFor={costId}
        hint={ppob ? "Terisi otomatis di form kasir." : a.variantCostHint}
      >
        <input
          id={costId}
          type="number"
          required
          placeholder={ppob ? "8000" : "500"}
          className={inputClassName()}
          value={cost}
          onChange={(e) => onCost(e.target.value)}
        />
      </Field>
      <Field
        label="Harga jual default (Rp)"
        htmlFor={sellId}
        optional
        hint="Opsional — mempercepat entri kasir."
      >
        <input
          id={sellId}
          type="number"
          placeholder="10000"
          className={inputClassName()}
          value={sell}
          onChange={(e) => onSell(e.target.value)}
        />
      </Field>
    </div>
  );
}

export default function AdminStokVoucherPage() {
  return (
    <AuthGate>
      <AdminStokVoucherContent />
    </AuthGate>
  );
}