import type { Transaction } from "@/lib/types";

const JUAL_STOK_GROSS_IN_TYPES = new Set([
  "act_voucher_fisik",
  "voucher_ready_sale",
  "accessory",
  "fuel_retail",
]);

/** Cash movement for balance / list totals (matches backend balance delta). */
export function transactionBalanceTotal(
  transaction: Pick<Transaction, "amount" | "fee" | "direction" | "productType" | "sourceMenu">,
): number {
  const amount = parseFloat(transaction.amount) || 0;
  const fee = parseFloat(transaction.fee) || 0;
  if (
    transaction.direction === "in" &&
    transaction.sourceMenu === "jual_stok" &&
    JUAL_STOK_GROSS_IN_TYPES.has(transaction.productType)
  ) {
    return amount;
  }
  return amount + fee;
}

export function transactionTotalAmount(
  transaction: Pick<Transaction, "amount" | "fee">,
): number {
  return (
    (parseFloat(transaction.amount) || 0) +
    (parseFloat(transaction.fee) || 0)
  );
}