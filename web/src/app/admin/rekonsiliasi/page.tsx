"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName, selectClassName } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { useAsyncMount } from "@/lib/useAsyncMount";
import {
  formatRupiah,
  getBranches,
  getMe,
  getReconciliationBranch,
  getReconciliationOverview,
  putReconciliationStated,
  setTargetBalance,
} from "@/lib/api";
import type {
  Branch,
  ReconciliationAccountRow,
  ReconciliationOverviewRow,
} from "@/lib/types";
import { formatLocalDateInput } from "@/lib/localDate";

function AdminRekonsiliasiContent() {
  const flash = useFlash();
  const router = useRouter();
  const [asOf, setAsOf] = useState(() => formatLocalDateInput());
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [overview, setOverview] = useState<ReconciliationOverviewRow[]>([]);
  const [accounts, setAccounts] = useState<ReconciliationAccountRow[]>([]);
  const [draft, setDraft] = useState<Record<string, { stated: string; note: string }>>({});
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    setOverview(await getReconciliationOverview(asOf));
  }, [asOf]);

  const loadBranch = useCallback(async () => {
    if (!branchId) {
      setAccounts([]);
      return;
    }
    const rows = await getReconciliationBranch(branchId, asOf);
    setAccounts(rows);
    const next: Record<string, { stated: string; note: string }> = {};
    for (const r of rows) {
      next[r.balanceSourceId] = {
        stated: r.statedBalance ?? "",
        note: r.note ?? "",
      };
    }
    setDraft(next);
  }, [asOf, branchId]);

  useAsyncMount(async (isActive) => {
    try {
      const me = await getMe();
      if (me.role !== "admin") {
        router.replace("/");
        return;
      }
      const b = await getBranches();
      if (!isActive()) return;
      setBranches(b);
      if (b.length > 0) setBranchId(b[0].id);
      await loadOverview();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [loadOverview, router]);

  useAsyncMount(
    async (isActive) => {
      if (!branchId) return;
      try {
        await loadBranch();
      } catch (e) {
        if (isActive()) {
          flash.showError(e instanceof Error ? e.message : "Gagal memuat cabang");
        }
      }
    },
    [branchId, loadBranch],
  );

  const branchName = useMemo(
    () => branches.find((b) => b.id === branchId)?.name ?? "",
    [branches, branchId],
  );

  async function refreshAll() {
    await loadOverview();
    await loadBranch();
  }

  async function onSaveStated(e: React.FormEvent) {
    e.preventDefault();
    if (!branchId) return;
    const entries = accounts
      .map((a) => {
        const d = draft[a.balanceSourceId];
        const stated = (d?.stated ?? "").trim();
        if (!stated) return null;
        return {
          balanceSourceId: a.balanceSourceId,
          statedBalance: stated,
          note: d?.note?.trim() || undefined,
        };
      })
      .filter(Boolean) as {
      balanceSourceId: string;
      statedBalance: string;
      note?: string;
    }[];
    if (entries.length === 0) {
      flash.showError("Isi minimal satu saldo riil");
      return;
    }
    setSaving(true);
    try {
      await putReconciliationStated({ asOf, branchId, entries });
      flash.showSuccess("Saldo riil disimpan");
      await refreshAll();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onAdjust(a: ReconciliationAccountRow) {
    const d = draft[a.balanceSourceId];
    const target = (d?.stated ?? a.statedBalance ?? "").trim();
    if (!target) {
      flash.showError("Isi saldo riil dulu");
      return;
    }
    if (!confirm(`Sesuaikan saldo Qora ke ${formatRupiah(target)}?`)) return;
    setSaving(true);
    try {
      await setTargetBalance(
        a.balanceSourceId,
        target,
        d?.note?.trim() || copy.admin.reconAdjustNote,
      );
      flash.showSuccess("Penyesuaian tercatat");
      await refreshAll();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyesuaikan");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;

  return (
    <PageContainer width="wide">
      <PageHeader title="Rekonsiliasi" subtitle={a.reconSubtitle} />

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void refreshAll();
        }}
      >
        <Field label="Tanggal snapshot riil" htmlFor="recon-date" hint={a.reconDateHint}>
          <input
            id="recon-date"
            type="date"
            className={inputClassName()}
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={saving} loadingLabel="Memuat…">
          Muat ulang
        </Button>
      </form>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">Ringkasan cabang</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-50 text-left text-zinc-600">
              <tr>
                <th className="px-4 py-2">Cabang</th>
                <th className="px-4 py-2">Akun minus</th>
                <th className="px-4 py-2">Selisih ≠ 0</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {overview.map((o) => (
                <tr key={o.branchId} className="border-t">
                  <td className="px-4 py-2 font-medium">{o.branchName}</td>
                  <td className="px-4 py-2">
                    {o.negativeCount > 0 ? (
                      <span className="text-red-700">{o.negativeCount}</span>
                    ) : (
                      "0"
                    )}
                  </td>
                  <td className="px-4 py-2">
                    {o.varianceCount > 0 ? (
                      <span className="text-amber-800">{o.varianceCount}</span>
                    ) : (
                      "0"
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      type="button"
                      className="underline"
                      onClick={() => setBranchId(o.branchId)}
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">Detail cabang</h2>
        <Field label="Cabang" htmlFor="recon-branch">
          <select
            id="recon-branch"
            className={selectClassName()}
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>

        {branchId && (
          <form onSubmit={onSaveStated} className="mt-4">
            <p className="mb-3 text-xs text-zinc-500">{a.reconComputedHint}</p>
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="min-w-full text-sm">
                <thead className="bg-zinc-50 text-left text-zinc-600">
                  <tr>
                    <th className="px-3 py-2">Akun</th>
                    <th className="px-3 py-2">Saldo Qora (sekarang)</th>
                    <th className="px-3 py-2">Saldo riil</th>
                    <th className="px-3 py-2">Selisih</th>
                    <th className="px-3 py-2">Catatan</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((row) => {
                    const d = draft[row.balanceSourceId] ?? { stated: "", note: "" };
                    const statedNum = parseFloat(d.stated);
                    const computed = parseFloat(row.computedBalance) || 0;
                    const variance =
                      d.stated.trim() !== "" && !Number.isNaN(statedNum)
                        ? statedNum - computed
                        : row.variance != null
                          ? parseFloat(row.variance)
                          : null;
                    return (
                      <tr
                        key={row.balanceSourceId}
                        className={`border-t ${row.isNegative ? "bg-red-50/50" : ""}`}
                      >
                        <td className="px-3 py-2">
                          <span className="font-medium">{row.name}</span>
                          <span className="block text-xs text-zinc-500">{row.kind}</span>
                        </td>
                        <td
                          className={`px-3 py-2 font-medium ${row.isNegative ? "text-red-700" : ""}`}
                        >
                          {formatRupiah(row.computedBalance)}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            className={inputClassName()}
                            value={d.stated}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                [row.balanceSourceId]: {
                                  ...d,
                                  stated: e.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          {variance != null && !Number.isNaN(variance) ? (
                            <span
                              className={
                                Math.abs(variance) > 0.001 ? "text-amber-800" : "text-zinc-600"
                              }
                            >
                              {variance >= 0 ? "+" : "−"}
                              {formatRupiah(Math.abs(variance))}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className={inputClassName()}
                            value={d.note}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                [row.balanceSourceId]: { ...d, note: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={saving}
                            className="text-sm underline"
                            onClick={() => void onAdjust(row)}
                          >
                            Sesuaikan
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Button type="submit" className="mt-4" loading={saving}>
              Simpan saldo riil
            </Button>
            {branchName && (
              <p className="mt-2 text-xs text-zinc-500">
                Cabang: {branchName} · tanggal snapshot: {asOf}
              </p>
            )}
          </form>
        )}
      </section>
    </PageContainer>
  );
}

export default function AdminRekonsiliasiPage() {
  return (
    <AuthGate>
      <AdminRekonsiliasiContent />
    </AuthGate>
  );
}