import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EditarView } from './EditarView';

export const metadata: Metadata = { title: 'Editar publicación' };

async function Editar({ params }: Pick<PageProps<'/editar/[id]'>, 'params'>) {
  const { id } = await params;
  return <EditarView key={id} id={id} />;
}

export default function Page({ params }: PageProps<'/editar/[id]'>) {
  return (
    <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
      <Editar params={params} />
    </Suspense>
  );
}
