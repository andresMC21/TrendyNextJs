import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FavoritosView } from './FavoritosView';

export const metadata: Metadata = { title: 'Favoritos' };

export default function Page() {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <FavoritosView />
    </Suspense>
  );
}
