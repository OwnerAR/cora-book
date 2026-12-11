"use client";

import { useCallback, useMemo, useState } from "react";
import { useAsyncMount } from "@/lib/useAsyncMount";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { FormModal } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import { useFlash } from "@/components/flash/FlashProvider";
import { AdminPageToolbar } from "@/components/ui/AdminPageToolbar";
import { SearchInput } from "@/components/ui/SearchInput";
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import { copy } from "@/lib/copy";
import { filterByQuery } from "@/lib/filterByQuery";
import { Button } from "@/components/ui/Button";
import {
  createAdminActivationProfile,
  createAdminVariant,
  formatRupiah,
  getAdminActivationProfiles,
  getAdminInventoryStock,
  getAdminInventoryVariants,
  getAdminStockBatches,
  getAdminVoucherSales,
  getAdminBalanceSources,
  getBranches,
  getMe,
  receiveAdminStock,
} from "@/lib/api";
import type {
  ActivationProfile,
  BalanceSourceAdmin,
  Branch,
  ProductVariant,
  StockBatch,
  StockLevel,
  VoucherSale,
} from "@/lib/types";

function variantTypeLabel(t: string) {
  if (t === "voucher_blank") return "Kosong";
  if (t === "voucher_ready") return "Sudah jadi";
  if (t === "accessory") return "Aksesoris";
  if (t === "fuel_retail") return "Bensin eceran";
  return t;
}

function AdminStokVoucherContent() {
  const flash = useFlash();
  const router = useRouter();
  const a = copy.admin;
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [profiles, setProfiles] = useState<ActivationProfile[]>([]);
  const [sales, setSales] = useState<VoucherSale[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [batchSearch, setBatchSearch] = useState("");

  const [variantOpen, setVariantOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [vName, setVName] = useState("");
  const [vProvider, setVProvider] = useState("Telkomsel");
  const [vType, setVType] = useState("voucher_blank");
  const [vCost, setVCost] = useState("");
  const [vSell, setVSell] = useState("");

  const [stockVariantId, setStockVariantId] = useState("");
  const [stockBranchId, setStockBranchId] = useState("");
  const [receiveQty, setReceiveQty] = useState("1");
  const [receiveUnitCost, setReceiveUnitCost] = useState("");
  const [receiveTotalPaid, setReceiveTotalPaid] = useState("");
  const [receiveCashId, setReceiveCashId] = useState("");
  const [branchCashSources, setBranchCashSources] = useState<BalanceSourceAdmin[]>(
    [],
  );
  const [receiveNote, setReceiveNote] = useState("");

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
    const [v, s, p, sa, b, bat] = await Promise.all([
      getAdminInventoryVariants(),
      getAdminInventoryStock(),
      getAdminActivationProfiles(),
      getAdminVoucherSales(),
      getBranches(),
      getAdminStockBatches(),
    ]);
    setVariants(v);
    setStock(s);
    setProfiles(p);
    setSales(sa);
    setBranches(b);
    setBatches(bat);
    if (v[0] && !stockVariantId) setStockVariantId(v[0].id);
    if (b[0] && !stockBranchId) setStockBranchId(b[0].id);
    const blank = v.find((x) => x.variantType === "voucher_blank");
    if (blank) setPBlankId(blank.id);
    if (stockBranchId || b[0]?.id) {
      const bid = stockBranchId || b[0]?.id;
      if (bid) {
        const src = await getAdminBalanceSources(bid);
        const cashOnly = src.filter((x) => x.kind === "cash");
        setBranchCashSources(cashOnly);
        if (cashOnly[0] && !receiveCashId) setReceiveCashId(cashOnly[0].id);
      }
    }
  }, [router, receiveCashId, stockBranchId, stockVariantId]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  const selectedVariant = variants.find((x) => x.id === stockVariantId);
  const fuelVariant = selectedVariant?.variantType === "fuel_retail";
  const fifoVariant =
    selectedVariant?.variantType === "voucher_ready" ||
    selectedVariant?.variantType === "accessory";

  const voucherVariants = useMemo(
    () => variants.filter((v) => v.variantType !== "accessory"),
    [variants],
  );
  const accessoryVariants = useMemo(
    () => variants.filter((v) => v.variantType === "accessory"),
    [variants],
  );

  const filteredStock = useMemo(
    () =>
      filterByQuery(stock, search, (s) => [
        s.variantName,
        branches.find((b) => b.id === s.branchId)?.name,
      ]),
    [stock, search, branches],
  );

  const filteredProfiles = useMemo(
    () =>
      filterByQuery(profiles, search, (p) => [
        p.name,
        p.blankVariantName,
      ]),
    [profiles, search],
  );

  const filteredBatches = useMemo(
    () =>
      filterByQuery(batches, batchSearch, (b) => [
        b.variantName,
        b.note,
        branches.find((br) => br.id === b.branchId)?.name,
      ]),
    [batches, batchSearch, branches],
  );

  async function addVariant(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAdminVariant({
        name: vName,
        provider: vProvider,
        variantType: vType,
        costPrice: vCost,
        defaultSellPrice: vSell || undefined,
      });
      flash.showSuccess("Varian ditambahkan");
      setVName("");
      setVariantOpen(false);
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setSaving(false);
    }
  }

  async function onReceive(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (fuelVariant) {
        await receiveAdminStock({
          variantId: stockVariantId,
          branchId: stockBranchId,
          qty: Number(receiveQty) || 0,
          cashSourceId: receiveCashId,
          totalPaid: receiveTotalPaid,
          note: receiveNote || undefined,
        });
      } else {
        await receiveAdminStock({
          variantId: stockVariantId,
          branchId: stockBranchId,
          qty: Number(receiveQty) || 0,
          unitCost: fifoVariant ? receiveUnitCost : undefined,
          note: receiveNote || undefined,
        });
      }
      flash.showSuccess("Stok diterima");
      setReceiveQty("1");
      setReceiveUnitCost("");
      setReceiveTotalPaid("");
      setReceiveNote("");
      setReceiveOpen(false);
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setSaving(false);
    }
  }

  async function addProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAdminActivationProfile({
        name: pName,
        provider: vProvider,
        blankVariantId: pBlankId,
        defaultPpobAmount: pPpob,
        defaultSellPrice: pSell || undefined,
      });
      flash.showSuccess("Profil act ditambahkan");
      setPName("");
      setProfileOpen(false);
      await load();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer width="wide" className="space-y-8">
      <PageHeader title="Stok" subtitle={a.stokSubtitle} />

      <p className="text-sm text-muted">{a.fifoHint}</p>

      <AdminPageToolbar search={search} onSearch={setSearch} placeholder={a.searchPlaceholder}>
        <Button type="button" variant="secondary" size="sm" onClick={() => setVariantOpen(true)}>
          + {a.addVariant}
        </Button>
        <Button type="button" size="sm" onClick={() => setReceiveOpen(true)}>
          + {a.receiveStock}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => setProfileOpen(true)}>
          + {a.addProfileAct}
        </Button>
      </AdminPageToolbar>

      <section className="rounded-xl border border-border bg-surface overflow-x-auto">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Varian voucher</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Nama</th>
              <th className="px-4 py-2">Jenis</th>
              <th className="px-4 py-2">HPP default</th>
              <th className="px-4 py-2">Jual default</th>
            </tr>
          </thead>
          <tbody>
            {filterByQuery(voucherVariants, search, (v) => [
              v.name,
              v.provider,
            ]).map((v) => (
              <tr key={v.id} className="border-t border-border">
                <td className="px-4 py-2">{v.name}</td>
                <td className="px-4 py-2">{variantTypeLabel(v.variantType)}</td>
                <td className="px-4 py-2">{formatRupiah(v.costPrice)}</td>
                <td className="px-4 py-2">
                  {v.defaultSellPrice ? formatRupiah(v.defaultSellPrice) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-border bg-surface overflow-x-auto">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Varian aksesoris</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Nama</th>
              <th className="px-4 py-2">HPP default</th>
              <th className="px-4 py-2">Jual default</th>
            </tr>
          </thead>
          <tbody>
            {filterByQuery(accessoryVariants, search, (v) => [v.name, v.provider]).map(
              (v) => (
                <tr key={v.id} className="border-t border-border">
                  <td className="px-4 py-2">{v.name}</td>
                  <td className="px-4 py-2">{formatRupiah(v.costPrice)}</td>
                  <td className="px-4 py-2">
                    {v.defaultSellPrice ? formatRupiah(v.defaultSellPrice) : "—"}
                  </td>
                </tr>
              ),
            )}
            {accessoryVariants.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-4 text-muted">
                  Belum ada varian aksesoris — tambah lewat {a.addVariant}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-border bg-surface overflow-x-auto">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Stok saat ini</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Varian</th>
              <th className="px-4 py-2">Cabang</th>
              <th className="px-4 py-2">Qty</th>
            </tr>
          </thead>
          <tbody>
            {filteredStock.map((s) => (
              <tr key={`${s.variantId}-${s.branchId}`} className="border-t border-border">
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

      <section className="rounded-xl border border-border bg-surface overflow-x-auto space-y-0">
        <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold">Batch terbuka (FIFO)</h2>
          <SearchInput
            value={batchSearch}
            onChange={setBatchSearch}
            placeholder={a.searchPlaceholder}
            className="max-w-xs"
          />
        </div>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Varian</th>
              <th className="px-4 py-2">Cabang</th>
              <th className="px-4 py-2">Sisa</th>
              <th className="px-4 py-2">HPP/lembar</th>
              <th className="px-4 py-2">Diterima</th>
            </tr>
          </thead>
          <tbody>
            {filteredBatches.map((b) => (
              <tr key={b.id} className="border-t border-border">
                <td className="px-4 py-2">{b.variantName}</td>
                <td className="px-4 py-2">
                  {branches.find((br) => br.id === b.branchId)?.name ?? b.branchId}
                </td>
                <td className="px-4 py-2">{b.qtyRemaining}</td>
                <td className="px-4 py-2">{formatRupiah(b.unitCost)}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {new Date(b.receivedAt).toLocaleString("id-ID")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-border bg-surface overflow-x-auto">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">
          Profil act ({filteredProfiles.length})
        </h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Nama</th>
              <th className="px-4 py-2">Voucher kosong</th>
              <th className="px-4 py-2">Default PPOB</th>
              <th className="px-4 py-2">Harga jual</th>
            </tr>
          </thead>
          <tbody>
            {filteredProfiles.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2">{p.blankVariantName ?? p.blankVariantId}</td>
                <td className="px-4 py-2">{formatRupiah(p.defaultPpobAmount)}</td>
                <td className="px-4 py-2">
                  {p.defaultSellPrice ? formatRupiah(p.defaultSellPrice) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-border bg-surface overflow-x-auto">
        <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Penjualan voucher</h2>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-4 py-2">Waktu</th>
              <th className="px-4 py-2">Jenis</th>
              <th className="px-4 py-2">Modal</th>
              <th className="px-4 py-2">Jual</th>
              <th className="px-4 py-2">Untung</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <td className="px-4 py-2 whitespace-nowrap">
                  {new Date(s.createdAt).toLocaleString("id-ID")}
                </td>
                <td className="px-4 py-2">
                  {s.kind === "act_voucher_fisik"
                    ? `Act ${s.profileName || ""}`
                    : s.kind === "accessory"
                      ? `Aksesoris ${s.readyVariantName || ""}`
                      : s.kind === "fuel_retail"
                        ? `Bensin ${s.readyVariantName || ""}`
                        : s.readyVariantName}
                </td>
                <td className="px-4 py-2">{formatRupiah(s.totalCost)}</td>
                <td className="px-4 py-2">{formatRupiah(s.sellAmount)}</td>
                <td className="px-4 py-2 text-success">
                  {formatRupiah(s.margin)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <FormModal
        open={variantOpen}
        title="Tambah varian"
        onClose={() => setVariantOpen(false)}
        onSubmit={addVariant}
        submitting={saving}
      >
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
          <Field label="Jenis" htmlFor="var-type" hint="Kosong / jadi / aksesoris / bensin eceran.">
            <select
              id="var-type"
              className={selectClassName()}
              value={vType}
              onChange={(e) => setVType(e.target.value)}
            >
              <option value="voucher_blank">Voucher kosong</option>
              <option value="voucher_ready">Voucher sudah jadi</option>
              <option value="accessory">Aksesoris</option>
              <option value="fuel_retail">Bensin eceran</option>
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
        <CostSellInputs cost={vCost} sell={vSell} onCost={setVCost} onSell={setVSell} />
      </FormModal>

      <FormModal
        open={receiveOpen}
        title="Terima stok"
        description={a.receiveStockHint}
        onClose={() => setReceiveOpen(false)}
        onSubmit={onReceive}
        submitLabel="Terima"
        submitting={saving}
      >
        <Field label="Varian" htmlFor="stock-var">
          <select
            id="stock-var"
            className={selectClassName()}
            value={stockVariantId}
            onChange={(e) => {
              setStockVariantId(e.target.value);
              const v = variants.find((x) => x.id === e.target.value);
              if (
                v &&
                (v.variantType === "voucher_ready" || v.variantType === "accessory")
              ) {
                setReceiveUnitCost(v.costPrice);
              }
            }}
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({variantTypeLabel(v.variantType)})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cabang" htmlFor="stock-branch">
          <select
            id="stock-branch"
            className={selectClassName()}
            value={stockBranchId}
            onChange={async (e) => {
              const bid = e.target.value;
              setStockBranchId(bid);
              try {
                const src = await getAdminBalanceSources(bid);
                const cashOnly = src.filter((x) => x.kind === "cash");
                setBranchCashSources(cashOnly);
                if (cashOnly[0]) setReceiveCashId(cashOnly[0].id);
              } catch {
                setBranchCashSources([]);
              }
            }}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={fuelVariant ? "Jumlah unit (liter)" : "Jumlah lembar"}
          htmlFor="recv-qty"
          hint="Ditambahkan ke stok, bukan total absolut."
        >
          <input
            id="recv-qty"
            type="number"
            min={1}
            required
            className={inputClassName()}
            value={receiveQty}
            onChange={(e) => setReceiveQty(e.target.value)}
          />
        </Field>
        {fuelVariant && (
          <>
            <Field
              label="Total bayar (Rp)"
              htmlFor="recv-total"
              hint={a.receiveFuelTotalHint}
            >
              <input
                id="recv-total"
                type="number"
                min={1}
                required
                className={inputClassName()}
                value={receiveTotalPaid}
                onChange={(e) => setReceiveTotalPaid(e.target.value)}
              />
            </Field>
            {branchCashSources.length === 0 ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {a.receiveFuelNoCash}
              </p>
            ) : (
              <Field
                label="Bayar dari kas"
                htmlFor="recv-cash"
                hint={a.receiveFuelCashHint}
              >
                <select
                  id="recv-cash"
                  className={selectClassName()}
                  value={receiveCashId}
                  onChange={(e) => setReceiveCashId(e.target.value)}
                  required
                >
                  {branchCashSources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {balanceSourceOptionLabel(s)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </>
        )}
        {fifoVariant && (
          <Field label="HPP per lembar (Rp)" htmlFor="recv-cost" hint="Wajib — masuk batch FIFO.">
            <input
              id="recv-cost"
              type="number"
              min={0}
              required
              className={inputClassName()}
              value={receiveUnitCost}
              onChange={(e) => setReceiveUnitCost(e.target.value)}
            />
          </Field>
        )}
        <Field label="Catatan" htmlFor="recv-note" optional>
          <input
            id="recv-note"
            className={inputClassName()}
            value={receiveNote}
            onChange={(e) => setReceiveNote(e.target.value)}
          />
        </Field>
      </FormModal>

      <FormModal
        open={profileOpen}
        title="Profil act voucher fisik"
        description={a.profileActHint}
        onClose={() => setProfileOpen(false)}
        onSubmit={addProfile}
        submitting={saving}
      >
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
      </FormModal>
    </PageContainer>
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