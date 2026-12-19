export function variantTypeLabel(t: string): string {
  if (t === "voucher_blank") return "Kosong";
  if (t === "voucher_ready") return "Sudah jadi";
  if (t === "accessory") return "Aksesoris";
  if (t === "fuel_retail") return "Bensin eceran";
  return t;
}