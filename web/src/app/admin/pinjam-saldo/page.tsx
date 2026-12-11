"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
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
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable } from "@/components/ui/TableSection";
import { copy } from "@/lib/copy";
import {
  tablePanel,
  tableRow,
  tableTd,
  tableTh,
  tableThead,
} from "@/lib/tableClasses";
import { Button } from "@/components/ui/Button";
import { filterByQuery } from "@/lib/filterByQuery";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  createBranchLoan,
  formatRupiah,
  getAdminBalanceSources,
  getBranchLoans,
  getBranches,
  getMe,
  settleBranchLoan,
} from "@/lib/api";
import type { BalanceSourceAdmin, Branch, BranchLoan } from "@/lib/types";

function AdminPinjamSaldoContent() {
  const flash = useFlash();
  const router = useRouter();
  const a = copy.admin;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loans, setLoans] = useState<BranchLoan[]>([]);
  const [fromSources, setFromSources] = useState<BalanceSourceAdmin[]>([]);
  const [toSources, setToSources] = useState<BalanceSourceAdmin[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"open" | "settled">("open");
  const [search, setSearch] = useState("");
  const [loanOpen, setLoanOpen] = useState(false);
  const [settleTarget, setSettleTarget] = useState<BranchLoan | null>(null);

  const [fromBranchId, setFromBranchId] = useState("");
  const [toBranchId, setToBranchId] = useState("");
  const [fromSourceId, setFromSourceId] = useState("");
  const [toSourceId, setToSourceId] = useState("");
  const [amount, setAmount] = useState("");
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");
  const [settleRef, setSettleRef] = useState("");
  const [settleNote, setSettleNote] = useState("");

  const loadLoans = useCallback(async () => {
    setLoans(await getBranchLoans(statusFilter));
  }, [statusFilter]);

  const load = useCallback(async () => {
    const me = await getMe();
    if (me.role !== "admin") {
      router.replace("/");
      return;
    }
    const b = await getBranches();
    setBranches(b);
    await loadLoans();
  }, [loadLoans, router]);

  useAsyncMount(async (isActive) => {
    try {
      await load();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [load]);

  useAsyncMount(async (isActive) => {
    if (!fromBranchId) return;
    try {
      const list = await getAdminBalanceSources(fromBranchId);
      if (!isActive()) return;
      setFromSources(list);
      setFromSourceId((prev) =>
        prev && list.some((s) => s.id === prev) ? prev : list[0]?.id ?? "",
      );
    } catch {
      /* ignore */
    }
  }, [fromBranchId]);

  useAsyncMount(async (isActive) => {
    if (!toBranchId) return;
    try {
      const list = await getAdminBalanceSources(toBranchId);
      if (!isActive()) return;
      setToSources(list);
      setToSourceId((prev) =>
        prev && list.some((s) => s.id === prev) ? prev : list[0]?.id ?? "",
      );
    } catch {
      /* ignore */
    }
  }, [toBranchId]);

  const filtered = useMemo(
    () =>
      filterByQuery(loans, search, (l) => [
        l.fromBranchName,
        l.toBranchName,
        l.fromBalanceSourceName,
        l.toBalanceSourceName,
        l.note,
        l.externalRef,
      ]),
    [loans, search],
  );

  function openLoanForm() {
    const fb = branches[0]?.id ?? "";
    const tb = branches[1]?.id ?? branches[0]?.id ?? "";
    setFromBranchId(fb);
    setToBranchId(tb === fb ? "" : tb);
    setAmount("");
    setExternalRef("");
    setNote("");
    setLoanOpen(true);
  }

  async function onSubmitLoan(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createBranchLoan({
        fromBranchId,
        toBranchId,
        fromBalanceSourceId: fromSourceId,
        toBalanceSourceId: toSourceId,
        amount,
        externalRef: externalRef || undefined,
        note: note || undefined,
      });
      flash.showSuccess("Pinjaman saldo tercatat");
      setLoanOpen(false);
      await loadLoans();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onSettle(e: React.FormEvent) {
    e.preventDefault();
    if (!settleTarget) return;
    setSaving(true);
    try {
      await settleBranchLoan(settleTarget.id, {
        externalRef: settleRef || undefined,
        note: settleNote || undefined,
      });
      flash.showSuccess("Pelunasan tercatat");
      setSettleTarget(null);
      await loadLoans();
    } catch (e) {
      flash.showError(e instanceof Error ? e.message : "Gagal pelunasan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer width="wide">
      <PageHeader title={a.pinjamSaldoTitle} subtitle={a.pinjamSaldoSubtitle} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => openLoanForm()}>
            Pinjamkan saldo ke cabang lain
          </Button>
          <select
            className={selectClassName()}
            value={statusFilter}
            onChange={(e) => {
              const v = e.target.value as "open" | "settled";
              setStatusFilter(v);
              void getBranchLoans(v).then(setLoans);
            }}
          >
            <option value="open">Terutang</option>
            <option value="settled">Lunas</option>
          </select>
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari cabang atau akun…"
          className="sm:max-w-xs"
        />
      </div>

      <div className={tablePanel}>
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableTh}>Dari</th>
              <th className={tableTh}>Ke</th>
              <th className={tableTh}>Akun</th>
              <th className={tableTh}>Nominal</th>
              <th className={tableTh}>Status</th>
              <th className={tableTh} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} className={tableRow}>
                <td className={tableTd}>{l.fromBranchName}</td>
                <td className={tableTd}>{l.toBranchName}</td>
                <td className={`${tableTd} text-muted`}>
                  {l.fromBalanceSourceName} → {l.toBalanceSourceName}
                </td>
                <td className={`${tableTd} font-medium`}>
                  {formatRupiah(l.amount)}
                </td>
                <td className={tableTd}>
                  {l.status === "open" ? "Terutang" : "Lunas"}
                </td>
                <td className={`${tableTd} text-right`}>
                  {l.status === "open" && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSettleRef("");
                        setSettleNote("");
                        setSettleTarget(l);
                      }}
                    >
                      Catat pelunasan
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className={`${tableTd} py-8 text-center text-muted`}>
                  Belum ada data pinjaman untuk filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </DataTable>
      </div>

      <FormModal
        open={loanOpen}
        onClose={() => setLoanOpen(false)}
        title="Pinjamkan saldo ke cabang lain"
        onSubmit={onSubmitLoan}
        submitLabel="Simpan"
        submitting={saving}
      >
        <Field label="Dari cabang (peminjam)" htmlFor="from-branch">
          <select
            id="from-branch"
            className={selectClassName()}
            value={fromBranchId}
            onChange={(e) => setFromBranchId(e.target.value)}
            required
          >
            <option value="">Pilih cabang</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Akun sumber di cabang peminjam" htmlFor="from-source">
          <select
            id="from-source"
            className={selectClassName()}
            value={fromSourceId}
            onChange={(e) => setFromSourceId(e.target.value)}
            required
          >
            {fromSources.map((s) => (
              <option key={s.id} value={s.id}>
                {balanceSourceOptionLabel(s)} — sisa{" "}
                {formatRupiah(s.currentBalance)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ke cabang (penerima)" htmlFor="to-branch">
          <select
            id="to-branch"
            className={selectClassName()}
            value={toBranchId}
            onChange={(e) => setToBranchId(e.target.value)}
            required
          >
            <option value="">Pilih cabang</option>
            {branches
              .filter((b) => b.id !== fromBranchId)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Akun tujuan di cabang penerima" htmlFor="to-source">
          <select
            id="to-source"
            className={selectClassName()}
            value={toSourceId}
            onChange={(e) => setToSourceId(e.target.value)}
            required
          >
            {toSources.map((s) => (
              <option key={s.id} value={s.id}>
                {balanceSourceOptionLabel(s)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nominal (Rp)" htmlFor="loan-amount" hint={a.pinjamSaldoAmountHint}>
          <input
            id="loan-amount"
            className={inputClassName()}
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </Field>
        <Field label="ID transaksi / bukti" htmlFor="loan-ref" hint={a.pinjamSaldoRefHint}>
          <input
            id="loan-ref"
            className={inputClassName()}
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
          />
        </Field>
        <Field label="Catatan" htmlFor="loan-note">
          <input
            id="loan-note"
            className={inputClassName()}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </FormModal>

      <FormModal
        open={!!settleTarget}
        onClose={() => setSettleTarget(null)}
        title={
          settleTarget
            ? `Pelunasan — ${formatRupiah(settleTarget.amount)}`
            : "Pelunasan"
        }
        onSubmit={onSettle}
        submitLabel="Catat pelunasan"
        submitting={saving}
      >
        {settleTarget && (
          <p className="mb-3 text-sm text-slate-600">
            Dari {settleTarget.toBranchName} ke {settleTarget.fromBranchName}{" "}
            ({settleTarget.toBalanceSourceName})
          </p>
        )}
        <Field label="Bukti transfer (opsional)" htmlFor="settle-ref">
          <input
            id="settle-ref"
            className={inputClassName()}
            value={settleRef}
            onChange={(e) => setSettleRef(e.target.value)}
          />
        </Field>
        <Field label="Catatan" htmlFor="settle-note">
          <input
            id="settle-note"
            className={inputClassName()}
            value={settleNote}
            onChange={(e) => setSettleNote(e.target.value)}
          />
        </Field>
      </FormModal>
    </PageContainer>
  );
}

export default function AdminPinjamSaldoPage() {
  return (
    <AuthGate>
      <AdminPinjamSaldoContent />
    </AuthGate>
  );
}