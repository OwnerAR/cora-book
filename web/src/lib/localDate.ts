/** Tanggal kalender lokal (bukan UTC) untuk input type="date" dan filter laporan. */
export function formatLocalDateInput(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Rentang default laporan: 7 hari terakhir termasuk hari ini (timezone browser). */
export function defaultReportRange(daysBack = 6): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - daysBack);
  return { from: formatLocalDateInput(from), to: formatLocalDateInput(to) };
}