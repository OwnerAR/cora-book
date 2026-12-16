import { formatRupiah } from "@/lib/api";
import { transactionBalanceTotal } from "@/lib/transactionAmount";
import type { Transaction } from "@/lib/types";

export const NON_CORRECTABLE_TYPES = new Set([
  "koreksi_batal",
  "koreksi_refund",
  "penyesuaian_saldo",
  "saldo_awal",
  "pinjaman_antar_cabang",
]);

export function canVoidTransaction(t: Transaction): boolean {
  return (
    (t.status ?? "active") === "active" &&
    !NON_CORRECTABLE_TYPES.has(t.productType)
  );
}

export function canRefundTransaction(t: Transaction): boolean {
  return canVoidTransaction(t) && t.direction === "in";
}

export function formatBalanceImpact(t: Transaction): string {
  const total = transactionBalanceTotal(t);
  const signed = t.direction === "in" ? total : -total;
  const prefix = signed >= 0 ? "+" : "−";
  return `${prefix}${formatRupiah(Math.abs(signed))}`;
}

export function relatedGroupRows(
  rows: Transaction[],
  anchor: Transaction,
): Transaction[] {
  if (!anchor.saleGroupId) return [anchor];
  const matched = rows
    .filter((r) => r.saleGroupId === anchor.saleGroupId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  return matched.length > 0 ? matched : [anchor];
}

export function refundAnchorForGroup(
  anchor: Transaction,
  group: Transaction[],
): Transaction | null {
  if (canRefundTransaction(anchor)) return anchor;
  return group.find((r) => canRefundTransaction(r)) ?? null;
}
