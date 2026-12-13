import type { Transaction } from "@/lib/types";

export function transactionTotalAmount(
  transaction: Pick<Transaction, "amount" | "fee">,
): number {
  return (
    (parseFloat(transaction.amount) || 0) +
    (parseFloat(transaction.fee) || 0)
  );
}
