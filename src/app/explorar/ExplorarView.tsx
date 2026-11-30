'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SelectField } from '@/components/Form';
import { Pagination } from '@/components/Pagination';
import { ProductGrid } from '@/components/ProductGrid';
import { BARRIOS } from '@/lib/barrios';
import { CONDICION } from '@/lib/format';
import { CONDICIONES, ORDENES, parseFilters } from '@/lib/explorarParams';
import { useProductStore } from '@/stores/productStore';

const DEBOUNCE_MS = 300;

export function ExplorarView() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const key = sp.toString();
  const { filters, page } = parseFilters(sp);

  const { items, total, limit, loading, error } = useProductStore();

  // La URL manda: cada vez que cambia, pedimos los datos.
  useEffect(() => {
    const parsed = parseFilters(new URLSearchParams(key));
    void useProductStore.getState().fetchList(parsed.filters, parsed.page);
  }, [key]);

  const update = (changes: Record<string, string | undefined>, mode: 'replace' | 'push' = 'replace') => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in changes)) next.delete('page'); // al cambiar un filtro volvemos a la página 1
    const query = next.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    if (mode === 'push') router.push(url, { scroll: true });
    else router.replace(url, { scroll: false });
  };

  // Búsqueda por texto con debounce (mismo patrón de StudentSearch del profe).
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const urlTerm = sp.get('q') ?? '';
  useEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = urlTerm;
  }, [urlTerm]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <main id="contenido" className="view on wrap">
      <h1>Explorar</h1>

      <div className="filters">
        <label className="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={input}
            type="search"
            defaultValue={urlTerm}
            placeholder="Busca por nombre o descripción"
            aria-label="Buscar productos"
            onChange={(e) => {
              const value = e.target.value;
              clearTimeout(timer.current);
              timer.current = setTimeout(() => update({ q: value.trim() || undefined }), DEBOUNCE_MS);
            }}
          />
        </label>

        <SelectField label="Barrio" value={filters.neighborhoodId ?? ''} onChange={(e) => update({ barrio: e.target.value || undefined })}>
          <option value="">Todos</option>
          {BARRIOS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nombre}
            </option>
          ))}
        </SelectField>

        <SelectField label="Condición" value={filters.condition ?? ''} onChange={(e) => update({ condicion: e.target.value || undefined })}>
          <option value="">Todas</option>
          {CONDICIONES.map((c) => (
            <option key={c} value={c}>
              {CONDICION[c]}
            </option>
          ))}
        </SelectField>

        <SelectField label="Ordenar por" value={filters.sort ?? 'recent'} onChange={(e) => update({ orden: e.target.value === 'recent' ? undefined : e.target.value })}>
          {ORDENES.filter((o) => o.value !== 'distance' || filters.sort === 'distance').map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="results">
        <h2>Resultados</h2>
        <span data-testid="total-resultados">{total} {total === 1 ? 'producto' : 'productos'}</span>
      </div>

      <ProductGrid
        items={items}
        loading={loading}
        error={error}
        empty={
          <>
            <p>No encontramos productos con esos filtros.</p>
            <button type="button" className="btn2" onClick={() => router.replace(pathname)}>
              Limpiar filtros
            </button>
          </>
        }
      />

      <Pagination page={page} total={total} limit={limit} onChange={(p) => update({ page: p === 1 ? undefined : String(p) }, 'push')} />
    </main>
  );
}
