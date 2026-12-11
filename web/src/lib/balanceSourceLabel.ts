import type { BalanceSource, BalanceSummary } from "@/lib/types";

/** Label dropdown: nama akun, plus provider bila ada. */
export function balanceSourceOptionLabel(s: {
  name: string;
  provider?: string;
}): string {
  const provider = s.provider?.trim();
  if (provider) {
    return `${s.name} - ${provider}`;
  }
  return s.name;
}

export function balanceSummaryLabel(b: BalanceSummary): string {
  return balanceSourceOptionLabel({
    name: b.balanceSourceName,
    provider: b.provider,
  });
}

/** Label akun by id — prefer daftar sumber (lengkap), lalu ringkasan saldo, lalu fallback nama. */
export function balanceSourceLabelById(
  id: string,
  sources: BalanceSource[],
  balances: BalanceSummary[],
  fallbackName?: string,
): string {
  const src = sources.find((s) => s.id === id);
  if (src) return balanceSourceOptionLabel(src);
  const sum = balances.find((b) => b.balanceSourceId === id);
  if (sum) return balanceSummaryLabel(sum);
  if (fallbackName) return balanceSourceOptionLabel({ name: fallbackName });
  return id;
}