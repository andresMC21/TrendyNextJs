'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Alert } from '@/components/Form';
import { Pagination } from '@/components/Pagination';
import { ProductCard } from '@/components/ProductCard';
import type { Product } from '@/lib/api';
import { paginate } from '@/lib/paginate';
import { notify } from '@/lib/toast';
import { useProductStore } from '@/stores/productStore';
import { useSession } from '@/stores/sessionStore';

const POR_PAGINA = 8;

export function FavoritosView() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { token } = useSession();
  const { favorites, favoritesLoaded, error } = useProductStore();

  // Espera a que SessionHydrator tenga el token (al recargar la página tarda un momento).
  useEffect(() => {
    if (!token) return;
    void useProductStore.getState().fetchFavorites();
  }, [token]);

  const pagina = paginate(favorites, Number(sp.get('page')) || 1, POR_PAGINA);

  const quitar = (p: Product) => {
    const { toggleFavorite } = useProductStore.getState();
    void toggleFavorite(p.id, p);
    notify('Quitado de favoritos', { label: 'Deshacer', run: () => void toggleFavorite(p.id, p) });
  };

  return (
    <main id="contenido" className="view on wrap">
      <h1>Favoritos</h1>

      {error && <Alert tone="error">{error}</Alert>}
      {!favoritesLoaded && !error && <div className="grid" aria-busy="true"><div className="card skel" /><div className="card skel" /></div>}

      {favoritesLoaded && favorites.length === 0 && (
        <div className="empty">
          <p>Todavía no has guardado productos.</p>
          <Link className="btn2" href="/explorar">
            Explorar productos
          </Link>
        </div>
      )}

      <div className="grid favgrid" data-testid="favoritos">
        {pagina.items.map((p) => (
          <ProductCard key={p.id} product={p} onFavorite={quitar} />
        ))}
      </div>

      {pagina.total > 0 && (
        <Pagination
          page={pagina.current}
          total={pagina.total}
          limit={POR_PAGINA}
          onChange={(n) => router.push(n === 1 ? pathname : `${pathname}?page=${n}`)}
        />
      )}
    </main>
  );
}
