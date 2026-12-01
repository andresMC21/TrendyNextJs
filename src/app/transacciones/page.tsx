import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TransaccionesView } from './TransaccionesView';

export const metadata: Metadata = { title: 'Mis transacciones' };

export default function Page() {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <TransaccionesView />
    </Suspense>
  );
}
