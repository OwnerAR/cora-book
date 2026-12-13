import type { Transaction } from "@/lib/types";

/** Label tampilan ID transaksi Qora per cabang, mis. TRX-000123 */
export function formatTransactionLabel(transactionNumber: number): string {
  if (!Number.isFinite(transactionNumber) || transactionNumber < 1) {
    return "—";
  }
  return `TRX-${String(Math.trunc(transactionNumber)).padStart(6, "0")}`;
}

export function formatTransactionLabelFromTx(t: Pick<Transaction, "transactionNumber">): string {
  return formatTransactionLabel(t.transactionNumber ?? 0);
}