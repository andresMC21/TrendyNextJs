'use client';

type PaginationProps = {
  /** Página actual, empezando en 1. */
  page: number;
  /** Total de elementos (no de páginas). */
  total: number;
  /** Elementos por página. */
  limit: number;
  onChange: (page: number) => void;
};

/** Números a mostrar: la primera, la última, la actual y sus vecinas; el resto como «…». */
function visiblePages(page: number, pages: number): (number | 'gap-start' | 'gap-end')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, k) => k + 1);
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const sorted = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | 'gap-start' | 'gap-end')[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(i === 1 ? 'gap-start' : 'gap-end');
    out.push(n);
  });
  return out;
}

/** Paginación con «anterior», «siguiente» y números. No se muestra si hay una sola página. */
export function Pagination({ page, total, limit, onChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  if (pages <= 1) return null;
  const current = Math.min(Math.max(1, page), pages);

  return (
    <nav className="pager" aria-label="Paginación">
      <button type="button" aria-label="Página anterior" disabled={current === 1} onClick={() => onChange(current - 1)}>
        ←
      </button>
      {visiblePages(current, pages).map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            aria-label={`Página ${item}`}
            aria-current={item === current}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ) : (
          <span key={item} aria-hidden="true" style={{ alignSelf: 'center', color: 'var(--mu)' }}>…</span>
        ),
      )}
      <button type="button" aria-label="Página siguiente" disabled={current === pages} onClick={() => onChange(current + 1)}>
        →
      </button>
    </nav>
  );
}
