'use client';

import type { ReactNode } from 'react';
import type { Product } from '@/lib/api';
import { Alert } from '@/components/Form';
import { ProductCard } from '@/components/ProductCard';

type ProductGridProps = {
  items: Product[];
  loading?: boolean;
  error?: string | null;
  empty?: ReactNode;
};

/** Cuadrícula con los tres estados de una lista: cargando, error y vacío. */
export function ProductGrid({ items, loading = false, error = null, empty }: ProductGridProps) {
  if (error) return <Alert tone="error">{error}</Alert>;
  if (loading && items.length === 0) {
    return (
      <div className="grid" aria-busy="true" aria-label="Cargando productos">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card skel" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="grid">
        <div className="empty">{empty ?? <p>No encontramos productos por ahora.</p>}</div>
      </div>
    );
  }
  return (
    <div className="grid">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
