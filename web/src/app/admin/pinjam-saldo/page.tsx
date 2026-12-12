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
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Alert } from "@/components/ui/Alert";
import { balanceSourceOptionLabel } from "@/lib/balanceSourceLabel";
import { AdminPageToolbar } from "@/components/ui/AdminPageToolbar";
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
    <AppPage>
      <PageHeader title={a.pinjamSaldoTitle} subtitle={a.pinjamSaldoSubtitle} />

      <div className="mt-4">
        <Alert variant="info">
          <p className="font-medium">{a.pinjamSaldoFlowIntro}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {a.pinjamSaldoFlowSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 text-foreground/90">{a.pinjamSaldoNotForDeposit}</p>
        </Alert>
      </div>

      <AdminPageToolbar
        search={search}
        onSearch={setSearch}
        placeholder="Cari cabang atau akun…"
        className="mb-4"
      >
        <Button type="button" size="sm" onClick={() => openLoanForm()}>
          + {a.pinjamSaldoCreateButton}
        </Button>
        <select
          className={`${selectClassName()} min-h-8 w-auto py-1 text-sm`}
          value={statusFilter}
          aria-label="Filter status pinjaman"
          onChange={(e) => {
            const v = e.target.value as "open" | "settled";
            setStatusFilter(v);
            void getBranchLoans(v).then(setLoans);
          }}
        >
          <option value="open">Belum lunas</option>
          <option value="settled">Sudah lunas</option>
        </select>
      </AdminPageToolbar>

      <div className={tablePanel}>
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableTh}>{a.pinjamSaldoTableLender}</th>
              <th className={tableTh}>{a.pinjamSaldoTableBorrower}</th>
              <th className={tableTh}>{a.pinjamSaldoTableAccounts}</th>
              <th className={tableTh}>Nominal</th>
              <th className={tableTh}>Status</th>
              <th className={tableTh} />
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} className={tableRow}>
                <td className={tableTd}>
                  <span className="font-medium">{l.fromBranchName}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Uang keluar
                  </span>
                </td>
                <td className={tableTd}>
                  <span className="font-medium">{l.toBranchName}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Uang masuk
                  </span>
                </td>
                <td className={`${tableTd} text-muted`}>
                  {l.fromBalanceSourceName}
                  <span className="mx-1 text-foreground">→</span>
                  {l.toBalanceSourceName}
                </td>
                <td className={`${tableTd} font-medium`}>
                  {formatRupiah(l.amount)}
                </td>
                <td className={tableTd}>
                  {l.status === "open" ? "Belum lunas" : "Lunas"}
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
                  {statusFilter === "open"
                    ? "Tidak ada pinjaman yang belum lunas."
                    : "Belum ada pinjaman yang sudah lunas."}
                </td>
              </tr>
            )}
          </tbody>
        </DataTable>
      </div>

      <FormModal
        open={loanOpen}
        onClose={() => setLoanOpen(false)}
        title={a.pinjamSaldoCreateButton}
        onSubmit={onSubmitLoan}
        submitLabel="Simpan pinjaman"
        submitting={saving}
      >
        <p className="text-sm font-medium text-foreground">Pemberi pinjaman</p>
        <Field
          label={a.pinjamSaldoLenderBranch}
          htmlFor="from-branch"
          hint={a.pinjamSaldoLenderBranchHint}
        >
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
        <Field label={a.pinjamSaldoLenderAccount} htmlFor="from-source">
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

        <p className="mt-2 text-sm font-medium text-foreground">
          Penerima pinjaman
        </p>
        <Field
          label={a.pinjamSaldoBorrowerBranch}
          htmlFor="to-branch"
          hint={a.pinjamSaldoBorrowerBranchHint}
        >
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
        <Field label={a.pinjamSaldoBorrowerAccount} htmlFor="to-source">
          <select
            id="to-source"
            className={selectClassName()}
            value={toSourceId}
            onChange={(e) => setToSourceId(e.target.value)}
            required
          >
            {toSources.map((s) => (
              <option key={s.id} value={s.id}>
                {balanceSourceOptionLabel(s)} — sisa{" "}
                {formatRupiah(s.currentBalance)}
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
        <Field label="ID transaksi / bukti" htmlFor="loan-ref" hint={a.pinjamSaldoRefHint} optional>
          <input
            id="loan-ref"
            className={inputClassName()}
            value={externalRef}
            onChange={(e) => setExternalRef(e.target.value)}
          />
        </Field>
        <Field label="Catatan" htmlFor="loan-note" optional>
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
        submitLabel="Simpan pelunasan"
        submitting={saving}
      >
        {settleTarget && (
          <p className="mb-3 text-sm text-muted">
            {a.pinjamSaldoSettleLead}{" "}
            <strong className="text-foreground">
              {settleTarget.toBranchName}
            </strong>{" "}
            mengembalikan ke{" "}
            <strong className="text-foreground">
              {settleTarget.fromBranchName}
            </strong>
            .
            <span className="mt-1 block text-xs">
              Akun: {settleTarget.toBalanceSourceName} (keluar) →{" "}
              {settleTarget.fromBalanceSourceName} (masuk)
            </span>
          </p>
        )}
        <Field label="Bukti transfer (opsional)" htmlFor="settle-ref" optional>
          <input
            id="settle-ref"
            className={inputClassName()}
            value={settleRef}
            onChange={(e) => setSettleRef(e.target.value)}
          />
        </Field>
        <Field label="Catatan" htmlFor="settle-note" optional>
          <input
            id="settle-note"
            className={inputClassName()}
            value={settleNote}
            onChange={(e) => setSettleNote(e.target.value)}
          />
        </Field>
      </FormModal>
    </AppPage>
  );
}

export default function AdminPinjamSaldoPage() {
  return (
    <AuthGate>
      <AdminPinjamSaldoContent />
    </AuthGate>
  );
}