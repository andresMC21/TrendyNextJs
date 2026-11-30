import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TransaccionView } from './TransaccionView';

export const metadata: Metadata = { title: 'Transacción' };

async function Transaccion({ params }: Pick<PageProps<'/transacciones/[id]'>, 'params'>) {
  const { id } = await params;
  return <TransaccionView key={id} id={id} />;
}

export default function Page({ params }: PageProps<'/transacciones/[id]'>) {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <Transaccion params={params} />
    </Suspense>
  );
}
