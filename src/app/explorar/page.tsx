import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExplorarView } from './ExplorarView';

export const metadata: Metadata = { title: 'Explorar' };

// useSearchParams (en ExplorarView) obliga a envolver la vista en <Suspense>.
export default function Page() {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <ExplorarView />
    </Suspense>
  );
}
