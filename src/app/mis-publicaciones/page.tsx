import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MisPublicacionesView } from './MisPublicacionesView';

export const metadata: Metadata = { title: 'Mis publicaciones' };

export default function Page() {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <MisPublicacionesView />
    </Suspense>
  );
}
