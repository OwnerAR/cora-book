import type { Transaction } from "@/lib/types";

const JUAL_STOK_PRODUCT_TYPES = new Set([
  "act_voucher_fisik",
  "voucher_ready_sale",
  "accessory",
  "fuel_retail",
]);

export function transactionMayHaveSaleContext(
  t: Pick<Transaction, "sourceMenu" | "productType">,
): boolean {
  if (t.sourceMenu === "jual_stok" || t.sourceMenu === "titip_jual") {
    return true;
  }
  if (t.productType === "consignment") {
    return true;
  }
  return JUAL_STOK_PRODUCT_TYPES.has(t.productType);
}