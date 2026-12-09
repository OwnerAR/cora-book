"use client";

import { useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Alert } from "@/components/ui/Alert";
import {
  Field,
  inputClassName,
  selectClassName,
} from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  getBalanceSources,
  lakupandaiTarikTunai,
  lakupandaiTransfer,
} from "@/lib/api";
import type { BalanceSource } from "@/lib/types";

function LakupandaiContent() {
  const [tab, setTab] = useState<"tarik" | "transfer">("tarik");
  const [sources, setSources] = useState<BalanceSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const agentSources = useMemo(
    () => sources.filter((s) => s.kind === "agent"),
    [sources],
  );
  const bankSources = useMemo(
    () => sources.filter((s) => s.kind === "bank"),
    [sources],
  );

  const [lakupandaiId, setLakupandaiId] = useState("");
  const [bankId, setBankId] = useState("");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("0");
  const [commission, setCommission] = useState("0");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  useAsyncMount(async (isActive) => {
    try {
      const b = await getBalanceSources();
      if (!isActive()) return;
      setSources(b);
      const lp = b.find((x) => x.kind === "agent");
      const bank = b.find((x) => x.kind === "bank");
      if (lp) setLakupandaiId(lp.id);
      if (bank) setBankId(bank.id);
    } catch (e) {
      if (isActive()) {
        setError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, []);

  async function onSubmitTarik(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await lakupandaiTarikTunai({
        lakupandaiSourceId: lakupandaiId,
        amount,
        fee: fee || "0",
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      setOk("Tarik tunai tercatat");
      setAmount("");
      setFee("0");
      setExternalRef("");
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSubmitTransfer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await lakupandaiTransfer({
        bankSourceId: bankId,
        lakupandaiSourceId: lakupandaiId,
        amount,
        commission: commission || "0",
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      setOk("Transfer tercatat — saldo rekening + komisi Lakupandai");
      setAmount("");
      setCommission("0");
      setExternalRef("");
      setNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <PageHeader
        title="Laku Pandai"
        subtitle="Tarik tunai atau transfer — saldo tercatat ke akun yang benar."
      />
      {error && <Alert variant="error">{error}</Alert>}
      {ok && <Alert variant="success">{ok}</Alert>}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 text-sm ${tab === "tarik" ? "bg-zinc-900 text-white" : "border border-zinc-300"}`}
          onClick={() => setTab("tarik")}
        >
          Tarik tunai
        </button>
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 text-sm ${tab === "transfer" ? "bg-zinc-900 text-white" : "border border-zinc-300"}`}
          onClick={() => setTab("transfer")}
        >
          Transfer
        </button>
      </div>

      {tab === "tarik" ? (
        <form onSubmit={onSubmitTarik} className="mt-6 flex flex-col gap-3">
          <Field label="Akun Lakupandai" htmlFor="lp-source">
            <select
              id="lp-source"
              className={selectClassName()}
              value={lakupandaiId}
              onChange={(e) => setLakupandaiId(e.target.value)}
              required
            >
              {agentSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nominal tarik (Rp)" htmlFor="lp-amount">
            <input
              id="lp-amount"
              type="number"
              min="1"
              required
              className={inputClassName()}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Komisi agen (Rp)" htmlFor="lp-fee">
            <input
              id="lp-fee"
              type="number"
              min="0"
              className={inputClassName()}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </Field>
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
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 rounded-lg bg-zinc-900 text-sm text-white"
          >
            Simpan tarik tunai
          </button>
        </form>
      ) : (
        <form onSubmit={onSubmitTransfer} className="mt-6 flex flex-col gap-3">
          <Field label="Rekening penerima" htmlFor="lp-bank">
            <select
              id="lp-bank"
              className={selectClassName()}
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              required
            >
              {bankSources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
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
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nominal transfer (Rp)" htmlFor="lp-tr-amount">
            <input
              id="lp-tr-amount"
              type="number"
              min="1"
              required
              className={inputClassName()}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Komisi ke Lakupandai (Rp)" htmlFor="lp-commission">
            <input
              id="lp-commission"
              type="number"
              min="0"
              className={inputClassName()}
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
            />
          </Field>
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
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 rounded-lg bg-zinc-900 text-sm text-white"
          >
            Simpan transfer
          </button>
        </form>
      )}
    </div>
  );
}

export default function LakupandaiPage() {
  return (
    <AuthGate>
      <LakupandaiContent />
    </AuthGate>
  );
}