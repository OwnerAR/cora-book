"use client";

import { useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/qora-field";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { RupiahInput } from "@/components/ui/RupiahInput";
import { tabButtonClass, marginPreviewBox, marginPreviewHint } from "@/lib/uiClasses";
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import { copy } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  formatRupiah,
  getBalanceSources,
  lakupandaiTarikTunai,
  lakupandaiTransfer,
} from "@/lib/api";
import type { BalanceSource } from "@/lib/types";

const lp = copy.lakupandai;

function parseNum(s: string): number | null {
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function LakupandaiContent() {
  const flash = useFlash();
  const [tab, setTab] = useState<"tarik" | "transfer">("tarik");
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [saving, setSaving] = useState(false);

  const agentSources = useMemo(
    () => sources.filter((s) => s.kind === "agent"),
    [sources],
  );
  const cashSources = useMemo(
    () => sources.filter((s) => s.kind === "cash"),
    [sources],
  );
  const transferDestSources = useMemo(
    () => sources.filter((s) => s.kind === "bank" || s.kind === "ppob"),
    [sources],
  );

  const [lakupandaiId, setLakupandaiId] = useState("");
  const [commissionSourceId, setCommissionSourceId] = useState("");
  const [bankId, setBankId] = useState("");
  const [adminCashId, setAdminCashId] = useState("");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("0");
  const [commission, setCommission] = useState("0");
  const [adminFee, setAdminFee] = useState("0");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  const agentCommission = tab === "tarik" ? fee : commission;

  const marginEst = useMemo(() => {
    const comm = parseNum(agentCommission) ?? 0;
    const adm = parseNum(adminFee) ?? 0;
    if (comm === 0 && adm === 0) return null;
    return comm + adm;
  }, [agentCommission, adminFee]);

  useAsyncMount(async (isActive) => {
    try {
      const b = await getBalanceSources();
      if (!isActive()) return;
      setSources(b);
      const lpAcc = b.find((x) => x.kind === "agent");
      const dest =
        b.find((x) => x.kind === "bank") ?? b.find((x) => x.kind === "ppob");
      const cash = b.find((x) => x.kind === "cash");
      if (lpAcc) {
        setLakupandaiId(lpAcc.id);
        setCommissionSourceId(lpAcc.id);
      }
      if (dest) setBankId(dest.id);
      if (cash) setAdminCashId(cash.id);
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [flash]);

  function adminFeePayload() {
    const n = parseNum(adminFee) ?? 0;
    if (n <= 0) return {};
    return {
      adminFee: String(n),
      adminCashSourceId: adminCashId,
    };
  }

  async function onSubmitTarik(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await lakupandaiTarikTunai({
        lakupandaiSourceId: lakupandaiId,
        commissionSourceId: commissionSourceId,
        amount,
        fee: fee || "0",
        ...adminFeePayload(),
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      flash.showSuccess("Tarik tunai tercatat");
      setAmount("");
      setFee("0");
      setAdminFee("0");
      setExternalRef("");
      setNote("");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSubmitTransfer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await lakupandaiTransfer({
        bankSourceId: bankId,
        lakupandaiSourceId: lakupandaiId,
        amount,
        commission: commission || "0",
        ...adminFeePayload(),
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      flash.showSuccess(
        "Transfer tercatat — saldo penerima dan komisi Lakupandai",
      );
      setAmount("");
      setCommission("0");
      setAdminFee("0");
      setExternalRef("");
      setNote("");
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  function renderAdminFeeFields(idPrefix: string) {
    return (
      <>
        <Field
          label="Biaya admin ke pelanggan (Rp)"
          htmlFor={`${idPrefix}-admin`}
          optional
          hint={lp.adminFeeHint}
        >
          <RupiahInput
            id={`${idPrefix}-admin`}
            value={adminFee}
            onValueChange={setAdminFee}
          />
        </Field>
        {(parseNum(adminFee) ?? 0) > 0 && (
          <Field
            label="Uang masuk biaya admin ke"
            htmlFor={`${idPrefix}-admin-cash`}
            hint={lp.adminCashHint}
          >
            <select
              id={`${idPrefix}-admin-cash`}
              className={selectClassName()}
              value={adminCashId}
              onChange={(e) => setAdminCashId(e.target.value)}
              required
            >
              {cashSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {balanceSourceOptionLabel(s)}
                </option>
              ))}
            </select>
          </Field>
        )}
      </>
    );
  }

  function renderMarginPreview() {
    if (marginEst === null) return null;
    return (
      <p className={marginPreviewBox}>
        {lp.marginPreview}: <strong>{formatRupiah(marginEst)}</strong>
        <span className={marginPreviewHint}>{lp.marginHint}</span>
      </p>
    );
  }

  return (
    <AppPage>
      <PageHeader
        title="Laku Pandai"
        subtitle="Tarik tunai atau transfer — saldo tercatat ke akun yang benar."
      />

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          className={`flex-1 ${tabButtonClass(tab === "tarik")}`}
          onClick={() => setTab("tarik")}
        >
          Tarik tunai
        </button>
        <button
          type="button"
          className={`flex-1 ${tabButtonClass(tab === "transfer")}`}
          onClick={() => setTab("transfer")}
        >
          Transfer
        </button>
      </div>

      {tab === "tarik" ? (
        <form onSubmit={onSubmitTarik} className="mt-6 flex flex-col gap-3">
          <Field label="Akun Penampung (Dana Kartu Pelanggan)" htmlFor="lp-source">
            <select
              id="lp-source"
              className={selectClassName()}
              value={lakupandaiId}
              onChange={(e) => setLakupandaiId(e.target.value)}
              required
            >
              {agentSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {balanceSourceOptionLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Akun Komisi Lakupandai" htmlFor="lp-commission-source">
            <select
              id="lp-commission-source"
              className={selectClassName()}
              value={commissionSourceId}
              onChange={(e) => setCommissionSourceId(e.target.value)}
              required
            >
              {agentSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {balanceSourceOptionLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nominal tarik (Rp)" htmlFor="lp-amount">
            <RupiahInput
              id="lp-amount"
              required
              value={amount}
              onValueChange={setAmount}
            />
          </Field>
          <Field
            label="Komisi dari agen (Rp)"
            htmlFor="lp-fee"
            hint={lp.agentCommissionHint}
          >
            <RupiahInput
              id="lp-fee"
              value={fee}
              onValueChange={setFee}
            />
          </Field>
          {renderAdminFeeFields("lp")}
          {renderMarginPreview()}
          <Field label="Referensi" htmlFor="lp-ref" optional>
            <input
              id="lp-ref"
              className={inputClassName()}
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
            />
          </Field>
          <Field label="Catatan" htmlFor="lp-note" optional>
            <input
              id="lp-note"
              className={inputClassName()}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <Button type="submit" fullWidth loading={saving}>
            Simpan tarik tunai
          </Button>
        </form>
      ) : (
        <form onSubmit={onSubmitTransfer} className="mt-6 flex flex-col gap-3">
          <Field label="Rekening / saldo PPOB penerima" htmlFor="lp-bank">
            <select
              id="lp-bank"
              className={selectClassName()}
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              required
            >
              {transferDestSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {balanceSourceOptionLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Akun komisi Lakupandai" htmlFor="lp-lp2">
            <select
              id="lp-lp2"
              className={selectClassName()}
              value={lakupandaiId}
              onChange={(e) => setLakupandaiId(e.target.value)}
              required
            >
              {agentSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {balanceSourceOptionLabel(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nominal transfer (Rp)" htmlFor="lp-tr-amount">
            <RupiahInput
              id="lp-tr-amount"
              required
              value={amount}
              onValueChange={setAmount}
            />
          </Field>
          <Field
            label="Komisi dari agen (Rp)"
            htmlFor="lp-commission"
            hint={lp.agentCommissionHint}
          >
            <RupiahInput
              id="lp-commission"
              value={commission}
              onValueChange={setCommission}
            />
          </Field>
          {renderAdminFeeFields("lp-tr")}
          {renderMarginPreview()}
          <Field label="Referensi" htmlFor="lp-tr-ref" optional>
            <input
              id="lp-tr-ref"
              className={inputClassName()}
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
            />
          </Field>
          <Field label="Catatan" htmlFor="lp-tr-note" optional>
            <input
              id="lp-tr-note"
              className={inputClassName()}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <Button type="submit" fullWidth loading={saving}>
            Simpan transfer
          </Button>
        </form>
      )}
    </AppPage>
  );
}

export default function LakupandaiPage() {
  return (
    <AuthGate>
      <LakupandaiContent />
    </AuthGate>
  );
}