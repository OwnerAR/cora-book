import type { FeeRecommendation } from "./types";

function toNum(s: string): number | null {
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Inclusive range match; narrowest span wins when multiple rules match. */
export function matchFeeRecommendation(
  rules: FeeRecommendation[],
  productType: string,
  amountStr: string,
): string | null {
  const amount = toNum(amountStr);
  if (amount === null || amount < 0) return null;

  let best: FeeRecommendation | null = null;
  for (const r of rules) {
    if (r.productType !== productType) continue;
    const min = toNum(r.amountMin);
    const max = toNum(r.amountMax);
    if (min === null || max === null) continue;
    if (amount < min || amount > max) continue;
    if (!best) {
      best = r;
      continue;
    }
    const span = max - min;
    const bestMin = toNum(best.amountMin)!;
    const bestMax = toNum(best.amountMax)!;
    if (span < bestMax - bestMin) best = r;
  }
  return best?.recommendedFee ?? null;
}