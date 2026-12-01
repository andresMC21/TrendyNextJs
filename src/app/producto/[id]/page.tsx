import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductoView } from './ProductoView';

export const metadata: Metadata = { title: 'Producto' };

async function Producto({ params }: Pick<PageProps<'/producto/[id]'>, 'params'>) {
  const { id } = await params;
  return <ProductoView key={id} id={id} />;
}

export default function Page({ params }: PageProps<'/producto/[id]'>) {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <Producto params={params} />
    </Suspense>
  );
}
