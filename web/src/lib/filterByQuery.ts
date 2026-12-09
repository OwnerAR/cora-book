/** Client-side filter: case-insensitive match on any string field. */
export function filterByQuery<T>(
  items: T[],
  query: string,
  fields: (item: T) => (string | undefined | null)[],
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => {
    const values = fields(item);
    return values.some((v) => (v ?? "").toLowerCase().includes(q));
  });
}