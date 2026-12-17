"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { DataTable, TableSection } from "@/components/ui/TableSection";
import { copy } from "@/lib/copy";
import {
  tablePanel,
  tableRow,
  tableRowNegative,
  tableTdCompact,
  tableThCompact,
  tableThead,
} from "@/lib/tableClasses";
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
  const [modalBranchId, setModalBranchId] = useState<string | null>(null);
  const [overview, setOverview] = useState<ReconciliationOverviewRow[]>([]);
  const [accounts, setAccounts] = useState<ReconciliationAccountRow[]>([]);
  const [draft, setDraft] = useState<Record<string, { stated: string; note: string }>>({});
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);

  const loadOverview = useCallback(async () => {
    setOverview(await getReconciliationOverview(asOf));
  }, [asOf]);

  const applyBranchRows = useCallback((rows: ReconciliationAccountRow[]) => {
    setAccounts(rows);
    const next: Record<string, { stated: string; note: string }> = {};
    for (const r of rows) {
      next[r.balanceSourceId] = {
        stated: r.statedBalance ?? "",
        note: r.note ?? "",
      };
    }
    setDraft(next);
  }, []);

  const loadBranchDetail = useCallback(
    async (branchId: string) => {
      const rows = await getReconciliationBranch(branchId, asOf);
      applyBranchRows(rows);
    },
    [applyBranchRows, asOf],
  );

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalBranchId(null);
    setAccounts([]);
    setDraft({});
  }, [saving]);

  const openBranchDetail = useCallback(
    async (branchId: string) => {
      setModalBranchId(branchId);
      setLoadingDetail(true);
      try {
        await loadBranchDetail(branchId);
      } catch (e) {
        setModalBranchId(null);
        flash.showError(
          e instanceof Error ? e.message : "Gagal memuat detail cabang",
        );
      } finally {
        setLoadingDetail(false);
      }
    },
    [flash, loadBranchDetail],
  );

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
      await loadOverview();
    } catch (e) {
      if (isActive()) {
        flash.showError(e instanceof Error ? e.message : "Gagal memuat");
      }
    }
  }, [flash, loadOverview, router]);

  const branchName = useMemo(() => {
    if (!modalBranchId) return "";
    return (
      branches.find((b) => b.id === modalBranchId)?.name ??
      overview.find((o) => o.branchId === modalBranchId)?.branchName ??
      ""
    );
  }, [branches, modalBranchId, overview]);

  async function refreshAll() {
    setLoadingRefresh(true);
    try {
      await loadOverview();
      if (modalBranchId) {
        await loadBranchDetail(modalBranchId);
      }
    } finally {
      setLoadingRefresh(false);
    }
  }

  async function onSaveStated(e: React.FormEvent) {
    e.preventDefault();
    if (!modalBranchId) return;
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
      await putReconciliationStated({
        asOf,
        branchId: modalBranchId,
        entries,
      });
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
  const modalOpen = modalBranchId !== null;

  return (
    <AppPage width="wide">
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
            onChange={(e) => {
              if (modalBranchId) closeModal();
              setAsOf(e.target.value);
            }}
          />
        </Field>
        <Button type="submit" loading={loadingRefresh} loadingLabel="Memuat…">
          Muat ulang
        </Button>
      </form>

      <TableSection title="Ringkasan cabang" className="mt-8">
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableThCompact}>Cabang</th>
              <th className={tableThCompact}>Akun minus</th>
              <th className={tableThCompact}>Selisih ≠ 0</th>
              <th className={tableThCompact} />
            </tr>
          </thead>
          <tbody>
            {overview.map((o) => (
              <tr key={o.branchId} className={tableRow}>
                <td className={`${tableTdCompact} font-medium`}>{o.branchName}</td>
                <td className={tableTdCompact}>
                  {o.negativeCount > 0 ? (
                    <span className="text-red-700">{o.negativeCount}</span>
                  ) : (
                    "0"
                  )}
                </td>
                <td className={tableTdCompact}>
                  {o.varianceCount > 0 ? (
                    <span className="text-amber-800 dark:text-amber-400">
                      {o.varianceCount}
                    </span>
                  ) : (
                    "0"
                  )}
                </td>
                <td className={tableTdCompact}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void openBranchDetail(o.branchId)}
                  >
                    Detail
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      </TableSection>

      <Modal
        open={modalOpen}
        size="wide"
        title={branchName ? `Rekonsiliasi — ${branchName}` : "Rekonsiliasi"}
        description={`Snapshot tanggal ${asOf}. ${a.reconComputedHint}`}
        onClose={closeModal}
        footer={
          modalOpen ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={closeModal}
              >
                Tutup
              </Button>
              <Button
                type="submit"
                form="recon-branch-form"
                loading={saving}
                loadingLabel="Menyimpan…"
              >
                Simpan saldo riil
              </Button>
            </div>
          ) : undefined
        }
      >
        {loadingDetail ? (
          <p className="py-8 text-center text-sm text-muted">Memuat akun…</p>
        ) : (
          <form id="recon-branch-form" onSubmit={onSaveStated}>
            <div className={`${tablePanel} overflow-x-auto`}>
              <DataTable>
                <thead className={tableThead}>
                  <tr>
                    <th className={tableThCompact}>Akun</th>
                    <th className={tableThCompact}>Saldo Qora (sekarang)</th>
                    <th className={tableThCompact}>Saldo riil</th>
                    <th className={tableThCompact}>Selisih</th>
                    <th className={tableThCompact}>Catatan</th>
                    <th className={tableThCompact} />
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((row) => {
                    const d = draft[row.balanceSourceId] ?? {
                      stated: "",
                      note: "",
                    };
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
                        className={`${tableRow} ${row.isNegative ? tableRowNegative : ""}`}
                      >
                        <td className={tableTdCompact}>
                          <span className="font-medium">{row.name}</span>
                          <span className="block text-xs text-muted">{row.kind}</span>
                        </td>
                        <td
                          className={`${tableTdCompact} font-medium ${row.isNegative ? "text-red-700" : ""}`}
                        >
                          {formatRupiah(row.computedBalance)}
                        </td>
                        <td className={tableTdCompact}>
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
                        <td className={tableTdCompact}>
                          {variance != null && !Number.isNaN(variance) ? (
                            <span
                              className={
                                Math.abs(variance) > 0.001
                                  ? "text-amber-800 dark:text-amber-400"
                                  : "text-muted"
                              }
                            >
                              {variance >= 0 ? "+" : "−"}
                              {formatRupiah(Math.abs(variance))}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={tableTdCompact}>
                          <input
                            className={inputClassName()}
                            value={d.note}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                [row.balanceSourceId]: {
                                  ...d,
                                  note: e.target.value,
                                },
                              }))
                            }
                          />
                        </td>
                        <td className={`${tableTdCompact} whitespace-nowrap`}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={saving}
                            onClick={() => void onAdjust(row)}
                          >
                            Sesuaikan
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          </form>
        )}
      </Modal>
    </AppPage>
  );
}

export default function AdminRekonsiliasiPage() {
  return (
    <AuthGate>
      <AdminRekonsiliasiContent />
    </AuthGate>
  );
}