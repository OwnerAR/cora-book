/** Angka murni (hanya digit) untuk state form dan API. */
export function parseNumericInput(display: string): string {
  return display.replace(/\D/g, "");
}

/** Tampilan integer dengan pemisah ribuan locale id-ID. */
export function formatIntegerId(digits: string): string {
  const d = parseNumericInput(digits);
  if (d === "") return "";
  const n = Number(d);
  if (!Number.isSafeInteger(n)) return d;
  return n.toLocaleString("id-ID");
}

/** Nominal Rupiah konter (bulat, tanpa desimal). */
export function formatRupiahInput(digits: string): string {
  return formatIntegerId(digits);
}

/** Nilai uang dari API (decimal string) → digit bulat untuk state form. */
export function apiMoneyToDigits(apiValue: string | undefined): string {
  if (!apiValue?.trim()) return "";
  const n = parseFloat(apiValue);
  if (Number.isNaN(n) || n < 0) return "";
  return String(Math.round(n));
}