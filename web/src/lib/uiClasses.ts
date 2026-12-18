/** Kelas Tailwind untuk tab & kotak preview (tombol pakai komponen Button). */

export const tabActive = "bg-brand text-primary-foreground";
export const tabIdle =
  "border border-border bg-surface text-foreground hover:bg-hover";

const tabBase = "min-h-11 rounded-lg px-4 py-2 text-sm font-medium transition-colors";

/** Tab strip halaman (jual stok, cabang, dll.) */
export function tabButtonClass(active: boolean) {
  return `${tabBase} ${active ? tabActive : tabIdle}`;
}

export const marginPreviewBox =
  "rounded-lg bg-success-muted px-3 py-2 text-sm text-success border border-success-border dark:text-success";

export const marginPreviewHint = "block text-xs text-success mt-0.5";

/** Panel kartu / tabel admin — otomatis ikut tema terang/gelap. */
/** Panel kartu — pola TailAdmin ComponentCard */
export const cardPanel =
  "rounded-2xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/3";

/** Kotak info peringatan — mendukung dark mode */
export const bannerWarning =
  "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-100";

export const bannerInfo =
  "rounded-lg border border-info-border bg-info-muted px-3 py-2 text-sm text-info dark:border-info-border dark:bg-info-muted dark:text-info";