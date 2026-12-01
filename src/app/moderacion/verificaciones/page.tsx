import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerificacionesView } from './VerificacionesView';

export const metadata: Metadata = { title: 'Verificaciones' };

export default function Page() {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <VerificacionesView />
    </Suspense>
  );
}
