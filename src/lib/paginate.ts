export type Paginated<T> = { items: T[]; current: number; totalPages: number; total: number };

/** Pagina un arreglo en el cliente. La página se ajusta si queda fuera de rango. */
export function paginate<T>(all: T[], page: number, perPage: number): Paginated<T> {
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const wanted = Number.isFinite(page) ? Math.floor(page) : 1;
  const current = Math.min(Math.max(1, wanted), totalPages);
  const start = (current - 1) * perPage;
  return { items: all.slice(start, start + perPage), current, totalPages, total };
}
