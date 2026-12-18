"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { Field, inputClassName } from "@/components/ui/qora-field";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { useFlash } from "@/components/flash/FlashProvider";
import { Button } from "@/components/ui/Button";
import { DataTable, TableSection } from "@/components/ui/TableSection";
import { QtyInput } from "@/components/ui/QtyInput";
import { RupiahInput } from "@/components/ui/RupiahInput";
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
import { apiMoneyToDigits, parseNumericInput } from "@/lib/numericInput";
import {
  formatRupiah,
  getBranches,
  getMe,
  getReconciliationBranch,
  getReconciliationOverview,
  getStockOpnameBranch,
  getStockOpnameOverview,
  putReconciliationStated,
  putStockOpnameStated,
  setTargetBalance,
  setTargetStockQty,
} from "@/lib/api";
import type {
  Branch,
  ReconciliationAccountRow,
  ReconciliationOverviewRow,
  StockOpnameRow,
  StockOpnameOverviewRow,
} from "@/lib/types";
import { formatLocalDateInput } from "@/lib/localDate";

function AdminRekonsiliasiContent() {
  const flash = useFlash();
  const router = useRouter();
  const [asOf, setAsOf] = useState(() => formatLocalDateInput());
  const [branches, setBranches] = useState<Branch[]>([]);
  const [modalBranchId, setModalBranchId] = useState<string | null>(null);
  const [modalStockBranchId, setModalStockBranchId] = useState<string | null>(null);
  const [overview, setOverview] = useState<ReconciliationOverviewRow[]>([]);
  const [stockOverview, setStockOverview] = useState<StockOpnameOverviewRow[]>([]);
  const [accounts, setAccounts] = useState<ReconciliationAccountRow[]>([]);
  const [stockRows, setStockRows] = useState<StockOpnameRow[]>([]);
  const [draft, setDraft] = useState<Record<string, { stated: string; note: string }>>({});
  const [stockDraft, setStockDraft] = useState<
    Record<string, { stated: string; note: string }>
  >({});
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingStockDetail, setLoadingStockDetail] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);

  const loadOverview = useCallback(async () => {
    const [bal, st] = await Promise.all([
      getReconciliationOverview(asOf),
      getStockOpnameOverview(asOf),
    ]);
    setOverview(bal);
    setStockOverview(st);
  }, [asOf]);

  const applyBranchRows = useCallback((rows: ReconciliationAccountRow[]) => {
    setAccounts(rows);
    const next: Record<string, { stated: string; note: string }> = {};
    for (const r of rows) {
      next[r.balanceSourceId] = {
        stated: apiMoneyToDigits(r.statedBalance),
        note: r.note ?? "",
      };
    }
    setDraft(next);
  }, []);

  const applyStockRows = useCallback((rows: StockOpnameRow[]) => {
    setStockRows(rows);
    const next: Record<string, { stated: string; note: string }> = {};
    for (const r of rows) {
      next[r.variantId] = {
        stated:
          r.statedQty != null ? String(r.statedQty) : "",
        note: r.note ?? "",
      };
    }
    setStockDraft(next);
  }, []);

  const loadBranchDetail = useCallback(
    async (branchId: string) => {
      const rows = await getReconciliationBranch(branchId, asOf);
      applyBranchRows(rows);
    },
    [applyBranchRows, asOf],
  );

  const loadStockBranchDetail = useCallback(
    async (branchId: string) => {
      const rows = await getStockOpnameBranch(branchId, asOf);
      applyStockRows(rows);
    },
    [applyStockRows, asOf],
  );

  const closeModal = useCallback(() => {
    if (saving) return;
    setModalBranchId(null);
    setAccounts([]);
    setDraft({});
  }, [saving]);

  const closeStockModal = useCallback(() => {
    if (saving) return;
    setModalStockBranchId(null);
    setStockRows([]);
    setStockDraft({});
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

  const openStockBranchDetail = useCallback(
    async (branchId: string) => {
      setModalStockBranchId(branchId);
      setLoadingStockDetail(true);
      try {
        await loadStockBranchDetail(branchId);
      } catch (e) {
        setModalStockBranchId(null);
        flash.showError(
          e instanceof Error ? e.message : "Gagal memuat stok cabang",
        );
      } finally {
        setLoadingStockDetail(false);
      }
    },
    [flash, loadStockBranchDetail],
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

  const stockBranchName = useMemo(() => {
    if (!modalStockBranchId) return "";
    return (
      branches.find((b) => b.id === modalStockBranchId)?.name ??
      stockOverview.find((o) => o.branchId === modalStockBranchId)?.branchName ??
      ""
    );
  }, [branches, modalStockBranchId, stockOverview]);

  async function refreshAll() {
    setLoadingRefresh(true);
    try {
      await loadOverview();
      if (modalBranchId) {
        await loadBranchDetail(modalBranchId);
      }
      if (modalStockBranchId) {
        await loadStockBranchDetail(modalStockBranchId);
      }
    } finally {
      setLoadingRefresh(false);
    }
  }

  function closeAnyModalOnDateChange() {
    if (modalBranchId) closeModal();
    if (modalStockBranchId) closeStockModal();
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

  async function onSaveStockStated(e: React.FormEvent) {
    e.preventDefault();
    if (!modalStockBranchId) return;
    const entries = stockRows
      .map((row) => {
        const d = stockDraft[row.variantId];
        const stated = (d?.stated ?? "").trim();
        if (!stated) return null;
        const qty = parseInt(stated, 10);
        if (Number.isNaN(qty) || qty < 0) return null;
        return {
          variantId: row.variantId,
          statedQty: qty,
          note: d?.note?.trim() || undefined,
        };
      })
      .filter(Boolean) as {
      variantId: string;
      statedQty: number;
      note?: string;
    }[];
    if (entries.length === 0) {
      flash.showError("Isi minimal satu stok riil");
      return;
    }
    setSaving(true);
    try {
      await putStockOpnameStated({
        asOf,
        branchId: modalStockBranchId,
        entries,
      });
      flash.showSuccess("Stok riil disimpan");
      await refreshAll();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onAdjust(a: ReconciliationAccountRow) {
    const d = draft[a.balanceSourceId];
    const target = (d?.stated ?? "").trim();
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

  async function onAdjustStock(row: StockOpnameRow) {
    const d = stockDraft[row.variantId];
    const targetStr = (d?.stated ?? "").trim();
    if (!targetStr) {
      flash.showError("Isi stok riil dulu");
      return;
    }
    const target = parseInt(targetStr, 10);
    if (Number.isNaN(target) || target < 0) {
      flash.showError("Stok riil tidak valid");
      return;
    }
    if (
      !confirm(
        `Sesuaikan stok Qora "${row.variantName}" ke ${target.toLocaleString("id-ID")} lembar?`,
      )
    ) {
      return;
    }
    if (!modalStockBranchId) return;
    setSaving(true);
    try {
      await setTargetStockQty({
        branchId: modalStockBranchId,
        variantId: row.variantId,
        targetQty: target,
        note: d?.note?.trim() || copy.admin.stockOpnameAdjustNote,
      });
      flash.showSuccess("Stok disesuaikan");
      await refreshAll();
    } catch (err) {
      flash.showError(err instanceof Error ? err.message : "Gagal menyesuaikan");
    } finally {
      setSaving(false);
    }
  }

  const a = copy.admin;
  const modalOpen = modalBranchId !== null;
  const stockModalOpen = modalStockBranchId !== null;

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
              closeAnyModalOnDateChange();
              setAsOf(e.target.value);
            }}
          />
        </Field>
        <Button type="submit" loading={loadingRefresh} loadingLabel="Memuat…">
          Muat ulang
        </Button>
      </form>

      <TableSection title="Ringkasan saldo cabang" className="mt-8">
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

      <TableSection title="Ringkasan stok (opname)" className="mt-8">
        <p className="mb-3 text-sm text-muted">{a.stockOpnameSubtitle}</p>
        <DataTable>
          <thead className={tableThead}>
            <tr>
              <th className={tableThCompact}>Cabang</th>
              <th className={tableThCompact}>Selisih ≠ 0</th>
              <th className={tableThCompact} />
            </tr>
          </thead>
          <tbody>
            {stockOverview.length === 0 && (
              <tr className={tableRow}>
                <td colSpan={3} className={`${tableTdCompact} text-muted`}>
                  Belum ada data stok per cabang.
                </td>
              </tr>
            )}
            {stockOverview.map((o) => (
              <tr key={o.branchId} className={tableRow}>
                <td className={`${tableTdCompact} font-medium`}>{o.branchName}</td>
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
                    onClick={() => void openStockBranchDetail(o.branchId)}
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
                    const statedNum =
                      d.stated.trim() !== ""
                        ? parseInt(parseNumericInput(d.stated), 10)
                        : NaN;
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
                          <RupiahInput
                            value={d.stated}
                            onValueChange={(stated) =>
                              setDraft((prev) => ({
                                ...prev,
                                [row.balanceSourceId]: { ...d, stated },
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

      <Modal
        open={stockModalOpen}
        size="wide"
        title={
          stockBranchName ? `Stok opname — ${stockBranchName}` : "Stok opname"
        }
        description={`Snapshot tanggal ${asOf}. ${a.stockOpnameComputedHint}`}
        onClose={closeStockModal}
        footer={
          stockModalOpen ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={closeStockModal}
              >
                Tutup
              </Button>
              <Button
                type="submit"
                form="stock-opname-form"
                loading={saving}
                loadingLabel="Menyimpan…"
              >
                Simpan stok riil
              </Button>
            </div>
          ) : undefined
        }
      >
        {loadingStockDetail ? (
          <p className="py-8 text-center text-sm text-muted">Memuat varian…</p>
        ) : (
          <form id="stock-opname-form" onSubmit={onSaveStockStated}>
            <div className={`${tablePanel} overflow-x-auto`}>
              <DataTable>
                <thead className={tableThead}>
                  <tr>
                    <th className={tableThCompact}>Varian</th>
                    <th className={tableThCompact}>Stok Qora</th>
                    <th className={tableThCompact}>Stok riil</th>
                    <th className={tableThCompact}>Selisih</th>
                    <th className={tableThCompact}>Catatan</th>
                    <th className={tableThCompact} />
                  </tr>
                </thead>
                <tbody>
                  {stockRows.map((row) => {
                    const d = stockDraft[row.variantId] ?? {
                      stated: "",
                      note: "",
                    };
                    const statedNum =
                      d.stated.trim() !== ""
                        ? parseInt(d.stated, 10)
                        : NaN;
                    const variance =
                      d.stated.trim() !== "" && !Number.isNaN(statedNum)
                        ? statedNum - row.computedQty
                        : row.variance ?? null;
                    return (
                      <tr key={row.variantId} className={tableRow}>
                        <td className={`${tableTdCompact} font-medium`}>
                          {row.variantName}
                        </td>
                        <td className={tableTdCompact}>{row.computedQty}</td>
                        <td className={tableTdCompact}>
                          <QtyInput
                            value={d.stated}
                            onValueChange={(stated) =>
                              setStockDraft((prev) => ({
                                ...prev,
                                [row.variantId]: { ...d, stated },
                              }))
                            }
                          />
                        </td>
                        <td className={tableTdCompact}>
                          {variance != null && !Number.isNaN(variance) ? (
                            <span
                              className={
                                variance !== 0
                                  ? "text-amber-800 dark:text-amber-400"
                                  : "text-muted"
                              }
                            >
                              {variance >= 0 ? "+" : "−"}
                              {Math.abs(variance).toLocaleString("id-ID")}
                            </span>
                          ) :
                            "—"
                          }
                        </td>
                        <td className={tableTdCompact}>
                          <input
                            className={inputClassName()}
                            value={d.note}
                            onChange={(e) =>
                              setStockDraft((prev) => ({
                                ...prev,
                                [row.variantId]: { ...d, note: e.target.value },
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
                            onClick={() => void onAdjustStock(row)}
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